import {readFileSync} from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import glob from 'fast-glob'
import ts from 'typescript'

export function findStoryFiles(pattern: string): string[] {
  // fast-glob expects forward slashes even for native Windows paths.
  return glob.sync(pattern.split(path.sep).join('/'), {onlyFiles: true})
}

export function lintStory(filename: string, source: string): string[] {
  return inspectStory(filename, source) ?? []
}

export function inspectStory(filename: string, source: string): string[] | undefined {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
  const variables = new Map<string, ts.Expression>()
  const assignments = new Map<string, Map<string, ts.Expression>>()
  const exports = new Map<string, ts.Expression | undefined>()
  const previews = new Set(['preview'])
  const errors: string[] = []
  const unknown = Symbol('unknown')
  let meta: ts.Expression | undefined

  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) {
      const name = statement.importClause?.name
      if (
        name &&
        ts.isStringLiteral(statement.moduleSpecifier) &&
        /(?:^|\/)\.storybook\/preview(?:\.[cm]?[jt]sx?)?$/.test(statement.moduleSpecifier.text)
      ) {
        previews.add(name.text)
      }
    } else if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      meta = statement.expression
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) {
          if (declaration.initializer) variables.set(declaration.name.text, declaration.initializer)
          if (statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
            exports.set(declaration.name.text, declaration.name)
          }
        }
      }
    } else if (ts.isFunctionDeclaration(statement) && statement.name) {
      if (statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
        exports.set(statement.name.text, statement.name)
      }
    } else if (ts.isExportDeclaration(statement) && statement.exportClause && !statement.isTypeOnly) {
      if (ts.isNamedExports(statement.exportClause) && !statement.moduleSpecifier) {
        for (const element of statement.exportClause.elements) {
          if (!element.isTypeOnly) exports.set(element.name.text, element.propertyName ?? element.name)
        }
      }
    } else if (ts.isExpressionStatement(statement) && ts.isBinaryExpression(statement.expression)) {
      const {left, right, operatorToken} = statement.expression
      if (
        operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        (ts.isPropertyAccessExpression(left) || ts.isElementAccessExpression(left)) &&
        ts.isIdentifier(left.expression)
      ) {
        const properties = assignments.get(left.expression.text) ?? new Map<string, ts.Expression>()
        const name = ts.isPropertyAccessExpression(left)
          ? left.name.text
          : ts.isStringLiteral(left.argumentExpression)
            ? left.argumentExpression.text
            : '*'
        properties.set(name, right)
        assignments.set(left.expression.text, properties)
      }
    }
  }

  function resolve(node: ts.Expression | undefined, seen = new Set<string>()): ts.Expression | undefined {
    if (!node) return undefined
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return resolve(node.expression, seen)
    }
    if (ts.isIdentifier(node) && variables.has(node.text)) {
      if (seen.has(node.text)) return undefined
      seen.add(node.text)
      return resolve(variables.get(node.text), seen)
    }
    return node
  }

  function isFactoryReceiver(node: ts.Expression, roots: Set<string>, seen = new Set<string>()): boolean {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return isFactoryReceiver(node.expression, roots, seen)
    }
    if (ts.isIdentifier(node)) {
      if (roots.has(node.text)) {
        return true
      }
      if (seen.has(node.text)) {
        return false
      }
      seen.add(node.text)
      const value = variables.get(node.text)
      return value ? isFactoryReceiver(value, roots, seen) : false
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'type'
    ) {
      return isFactoryReceiver(node.expression.expression, roots, seen)
    }
    return false
  }

  function factoryInput(
    node: ts.Expression | undefined,
    method: 'meta' | 'story',
    roots: Set<string>,
  ): ts.Expression | undefined {
    const call = resolve(node)
    if (
      !call ||
      !ts.isCallExpression(call) ||
      !ts.isPropertyAccessExpression(call.expression) ||
      call.expression.name.text !== method ||
      !isFactoryReceiver(call.expression.expression, roots)
    ) {
      return undefined
    }
    return call.arguments[0]
  }

  const storyMetas = new Set<string>()
  for (const [name, initializer] of variables) {
    const input = factoryInput(initializer, 'meta', previews)
    if (input) {
      storyMetas.add(name)
      meta ??= input
    }
  }
  meta = factoryInput(meta, 'meta', previews) ?? meta

  function hasAssignedSpread(node: ts.Expression, seen = new Set<string>()): boolean {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return hasAssignedSpread(node.expression, seen)
    }
    if (!ts.isIdentifier(node) || seen.has(node.text)) return false
    if (assignments.has(node.text)) return true
    seen.add(node.text)
    const value = variables.get(node.text)
    const object = resolve(value)
    if (object && [...assignments.keys()].some(name => resolve(variables.get(name)) === object)) return true
    return value ? hasAssignedSpread(value, seen) : false
  }

  function lookup(
    node: ts.Expression | undefined,
    name: string,
    seen = new Set<ts.Expression>(),
  ): ts.Expression | typeof unknown | undefined {
    if (node && ts.isIdentifier(node)) {
      if (assignments.get(node.text)?.has('*')) return unknown
      const assigned = assignments.get(node.text)?.get(name)
      if (assigned) return assigned
    }
    const object = resolve(node)
    if (!object || !ts.isObjectLiteralExpression(object)) return undefined
    if (seen.has(object)) return unknown
    seen.add(object)
    for (let index = object.properties.length - 1; index >= 0; index--) {
      const member = object.properties[index]
      if (ts.isSpreadAssignment(member)) {
        if (hasAssignedSpread(member.expression)) return unknown
        const spread = resolve(member.expression)
        if (!spread || !ts.isObjectLiteralExpression(spread)) return unknown
        const value = lookup(member.expression, name, new Set(seen))
        if (value !== undefined) return value
      } else if (ts.isComputedPropertyName(member.name)) {
        return unknown
      }
      if (
        member.name &&
        (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) &&
        member.name.text === name
      ) {
        if (ts.isPropertyAssignment(member)) return member.initializer
        if (ts.isShorthandPropertyAssignment(member)) return member.name
        return unknown
      }
    }
    return undefined
  }

  function reportUnknown() {
    const message = 'Cannot verify object properties with an unreadable spread or computed key.'
    if (!errors.includes(message)) errors.push(message)
  }

  function property(node: ts.Expression | undefined, name: string): ts.Expression | undefined {
    if (!node) return undefined
    const result = lookup(node, name)
    if (result === unknown) {
      reportUnknown()
      return undefined
    }
    return result
  }

  function entries(node: ts.Expression | undefined): Array<[string, ts.Expression]> {
    const result = new Map<string, ts.Expression>()
    function collect(value: ts.Expression, seen: Set<ts.Expression>) {
      const object = resolve(value)
      if (!object || !ts.isObjectLiteralExpression(object) || seen.has(object)) {
        reportUnknown()
        return
      }
      seen.add(object)
      for (const member of object.properties) {
        if (ts.isSpreadAssignment(member)) {
          if (hasAssignedSpread(member.expression)) reportUnknown()
          else collect(member.expression, new Set(seen))
        } else if (
          ts.isPropertyAssignment(member) &&
          (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))
        ) {
          result.set(member.name.text, member.initializer)
        } else if (ts.isShorthandPropertyAssignment(member)) {
          result.set(member.name.text, member.name)
        } else {
          reportUnknown()
        }
      }
    }
    if (node) collect(node, new Set())
    return [...result]
  }

  function mergedProperty(
    base: ts.Expression | undefined,
    override: ts.Expression | undefined,
    name: string,
  ): ts.Expression | undefined {
    const resolvedOverride = resolve(override)
    if (override && (!resolvedOverride || !ts.isObjectLiteralExpression(resolvedOverride))) {
      return property(override, name)
    }
    const value = property(override, name)
    const resolved = resolve(value)
    if (resolved && ((ts.isIdentifier(resolved) && resolved.text === 'undefined') || ts.isVoidExpression(resolved))) {
      return property(base, name)
    }
    return value ?? property(base, name)
  }

  function matchesFilter(node: ts.Expression | undefined, name: string): boolean | undefined {
    const filter = resolve(node)
    if (filter && ts.isArrayLiteralExpression(filter)) {
      return filter.elements.some(element => ts.isStringLiteral(element) && element.text === name)
    }
    if (filter && ts.isRegularExpressionLiteral(filter)) {
      const lastSlash = filter.text.lastIndexOf('/')
      return new RegExp(filter.text.slice(1, lastSlash), filter.text.slice(lastSlash + 1)).test(name)
    }
    return undefined
  }

  const titleNode = resolve(property(meta, 'title'))
  const title =
    titleNode && (ts.isStringLiteral(titleNode) || ts.isNoSubstitutionTemplateLiteral(titleNode))
      ? titleNode.text
      : undefined
  if (title && /^(Behaviors|Hooks|Octicons)\//.test(title)) return undefined

  const basename = path.basename(filename)
  const match = /^([^.]+)(?:\.[^.]+)*?(?:\.(features|examples|dev))?\.stories\.tsx$/.exec(basename)
  if (!match) {
    errors.push('Use <ComponentName>[.<topic>][.features|.examples|.dev].stories.tsx.')
    return errors
  }
  const [, component, category] = match
  if (!category && basename !== `${component}.stories.tsx`) {
    errors.push('Split stories must use a .features, .examples, or .dev suffix before .stories.tsx.')
  }
  const suffix = category ? `/${category[0].toUpperCase()}${category.slice(1)}` : ''
  const expected = `Components/${component}${suffix}`
  const titleWithoutPrefix = title?.replace(/^(Experimental|Deprecated|Private)\//, '')
  const titleParts = titleWithoutPrefix?.split('/') ?? []
  const componentIndex = titleParts.lastIndexOf(component)
  const validTitle =
    titleParts[0] === 'Components' &&
    componentIndex > 0 &&
    (category ? titleParts[componentIndex + 1] === suffix.slice(1) : componentIndex === titleParts.length - 1)
  const stressTest = basename === `${component}.stress.dev.stories.tsx`
  if (!(stressTest ? title === `StressTests/Components/${component}` : validTitle)) {
    errors.push(
      `Use title '${stressTest ? `StressTests/Components/${component}` : expected}' (preserve existing groups/prefixes).`,
    )
  }

  if (!category) {
    for (const name of ['Default', 'Playground']) {
      if (!exports.has(name)) errors.push(`Component stories must export ${name}.`)
    }
    if (exports.has('Playground')) {
      const exportedPlayground = exports.get('Playground')
      const playground = factoryInput(exportedPlayground, 'story', storyMetas) ?? exportedPlayground
      const metaControls = property(property(meta, 'parameters'), 'controls')
      const storyControls = property(property(playground, 'parameters'), 'controls')
      const controlsDisabled =
        resolve(property(storyControls, 'disable') ?? property(metaControls, 'disable'))?.kind ===
        ts.SyntaxKind.TrueKeyword
      const include = property(storyControls, 'include') ?? property(metaControls, 'include')
      const exclude = property(storyControls, 'exclude') ?? property(metaControls, 'exclude')
      const metaArgTypes = new Map(entries(property(meta, 'argTypes')))
      const storyArgTypes = new Map(entries(property(playground, 'argTypes')))
      const args = new Map([...entries(property(meta, 'args')), ...entries(property(playground, 'args'))])
      const exposedControls = new Set([...metaArgTypes.keys(), ...storyArgTypes.keys(), ...args.keys()])
      const hasControls = [...exposedControls].some(name => {
        if ((include && matchesFilter(include, name) !== true) || (exclude && matchesFilter(exclude, name) !== false)) {
          return false
        }
        const storyArgType = storyArgTypes.get(name)
        const resolvedStoryArgType = resolve(storyArgType)
        const metaArgType =
          storyArgType && (!resolvedStoryArgType || !ts.isObjectLiteralExpression(resolvedStoryArgType))
            ? undefined
            : metaArgTypes.get(name)
        const metaControl = property(metaArgType, 'control')
        const storyControl = property(storyArgType, 'control')
        const control = resolve(mergedProperty(metaArgType, storyArgType, 'control'))
        const metaTable = property(metaArgType, 'table')
        const storyTable = property(storyArgType, 'table')
        const storyControlType = property(storyControl, 'type')
        const storyControlDisable = property(storyControl, 'disable')
        const resolvedStoryDisable = resolve(storyControlDisable)
        const controlDisable = resolve(
          storyControlType && !storyControlDisable ? undefined : mergedProperty(metaControl, storyControl, 'disable'),
        )
        const inheritedControlDisabled =
          control &&
          ts.isObjectLiteralExpression(control) &&
          ((!storyControlType && !storyControlDisable) ||
            (resolvedStoryDisable &&
              ((ts.isIdentifier(resolvedStoryDisable) && resolvedStoryDisable.text === 'undefined') ||
                ts.isVoidExpression(resolvedStoryDisable)))) &&
          resolve(metaControl)?.kind === ts.SyntaxKind.FalseKeyword
        if (
          control?.kind === ts.SyntaxKind.FalseKeyword ||
          control?.kind === ts.SyntaxKind.NullKeyword ||
          controlDisable?.kind === ts.SyntaxKind.TrueKeyword ||
          inheritedControlDisabled ||
          resolve(mergedProperty(metaTable, storyTable, 'disable'))?.kind === ts.SyntaxKind.TrueKeyword
        ) {
          return false
        }
        if (control) {
          const metaControlValue = resolve(metaControl)
          const type = ts.isObjectLiteralExpression(control)
            ? resolve(
                mergedProperty(metaControl, storyControl, 'type') ??
                  (metaControlValue && ts.isStringLiteral(metaControlValue) ? metaControlValue : undefined),
              )
            : control
          return !!type && ts.isStringLiteral(type) && type.text.length > 0
        }
        const metaType = property(metaArgType, 'type')
        const storyType = property(storyArgType, 'type')
        const type = resolve(mergedProperty(metaArgType, storyArgType, 'type'))
        const metaTypeValue = resolve(metaType)
        const typeName =
          type && ts.isObjectLiteralExpression(type)
            ? resolve(
                mergedProperty(metaType, storyType, 'name') ??
                  (metaTypeValue && ts.isStringLiteral(metaTypeValue) ? metaTypeValue : undefined),
              )
            : type
        if (
          typeName &&
          ts.isStringLiteral(typeName) &&
          ['string', 'number', 'boolean', 'enum'].includes(typeName.text)
        ) {
          return true
        }
        return !!property(meta, 'component') && args.has(name)
      })
      if (controlsDisabled || !hasControls) {
        errors.push(
          'Playground must expose controls: provide enabled argTypes, or component with nonempty args for inference.',
        )
      }
    }
  }

  return errors
}

if (import.meta.main) {
  const {positionals, values} = parseArgs({
    allowPositionals: true,
    options: {help: {type: 'boolean', short: 'h'}},
  })
  if (values.help) {
    process.stdout.write(
      'Usage: npm run lint:storybook -- [file-or-glob ...]\nDefaults to packages/react/src/**/*.stories.{js,jsx,ts,tsx}\n',
    )
  } else {
    const patterns = positionals.length ? positionals : ['packages/react/src/**/*.stories.{js,jsx,ts,tsx}']
    const files = new Set<string>()
    for (const pattern of patterns) {
      const matches = findStoryFiles(pattern)
      if (!matches.length) {
        process.stderr.write(`No story files matched: ${pattern}\n`)
        process.exitCode = 1
      }
      for (const filename of matches) files.add(filename)
    }
    let violations = 0
    for (const filename of [...files].sort()) {
      const errors = lintStory(filename, readFileSync(filename, 'utf8'))
      for (const error of errors) process.stderr.write(`${filename}: ${error}\n`)
      violations += errors.length
    }
    if (violations) process.exitCode = 1
    process.stdout.write(`Checked ${files.size} story files; ${violations} convention violations.\n`)
  }
}
