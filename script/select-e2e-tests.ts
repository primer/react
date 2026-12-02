import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {createRequire, isBuiltin} from 'node:module'
import path from 'node:path'
import {parseArgs} from 'node:util'
import ts from 'typescript'
import type {E2ESelection} from '../e2e/test-helpers/selection'

interface Story {
  id: string
  filename: string
}

interface Change {
  status: string
  filename: string
}

const sourceFile = /\.(?:[cm]?[jt]sx?)$/
const sourceRoot = /^packages\/(?:react|styled-react)\/src\//
const graphRoot = /^(?:e2e\/|packages\/(?:react|styled-react)\/(?:src|\.storybook|storybook-static)\/)/
const axeFile = 'e2e/components/Axe.test.ts'

const compilerOptions: ts.CompilerOptions = {
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ESNext,
  jsx: ts.JsxEmit.Preserve,
  allowJs: true,
  skipLibCheck: true,
}

// Unknown edges are affected, never evidence that a story can be omitted.
function storyDependencies(root: string) {
  const dependencies = new Map<string, string[] | undefined>()
  const uncertain = new Set<string>()
  const host = ts.sys
  const cache = ts.createModuleResolutionCache(root, name => name, compilerOptions)

  function imports(filename: string): string[] | undefined {
    if (dependencies.has(filename)) return dependencies.get(filename)
    if (!sourceFile.test(filename)) {
      const edges: string[] = []
      let unknown = filename.endsWith('.mdx')
      if (filename.endsWith('.css')) {
        const remaining = fs
          .readFileSync(filename, 'utf8')
          .replace(/\burl\(\s*(['"])data:[^'"]*\1\s*\)/gi, '')
          .replace(/@import\s+(['"])([^'"\\]+)\1\s*;/g, (_statement, _quote: string, reference: string) => {
            try {
              const target = createRequire(filename).resolve(reference)
              if (!target.includes('/node_modules/')) {
                if (graphRoot.test(path.relative(root, target))) {
                  edges.push(target)
                } else {
                  unknown = true
                }
              }
            } catch {
              unknown = true
            }
            return ''
          })
        if (/@import\b|@value\b|\burl\s*\(|\bcomposes\s*:/i.test(remaining)) unknown = true
      }
      dependencies.set(filename, unknown ? undefined : edges)
      return dependencies.get(filename)
    }
    const contents = fs.readFileSync(filename, 'utf8')
    const ast = ts.createSourceFile(filename, contents, ts.ScriptTarget.Latest, true)
    const references = new Set<string>()
    let unknown = false
    function visit(node: ts.Node) {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        references.add(node.moduleSpecifier.text)
      }
      if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
      ) {
        const argument = node.arguments[0]
        if (argument && ts.isStringLiteral(argument)) references.add(argument.text)
        else unknown = true
      }
      if (
        (ts.isMetaProperty(node) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name.text === 'env')) ||
        ts.isImportEqualsDeclaration(node)
      ) {
        unknown = true
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
    const result: string[] = []
    for (const reference of references) {
      if (isBuiltin(reference)) continue
      const asset = path.resolve(path.dirname(filename), reference)
      // Resolve the runtime stylesheet, not its generated .css.d.ts declaration.
      if (reference.startsWith('.') && reference.endsWith('.css') && fs.existsSync(asset)) {
        result.push(asset)
        continue
      }
      const resolved = ts.resolveModuleName(reference, filename, compilerOptions, host, cache).resolvedModule
      if (resolved) {
        const target = resolved.resolvedFileName
        if (!target.includes('/node_modules/')) {
          if (!graphRoot.test(path.relative(root, target))) unknown = true
          else result.push(target)
        }
      } else if (reference.startsWith('.') && fs.existsSync(asset) && fs.statSync(asset).isFile()) {
        result.push(asset)
      } else {
        unknown = true
      }
    }
    dependencies.set(filename, unknown ? undefined : result)
    return dependencies.get(filename)
  }

  function affected(filename: string, changed: Set<string>) {
    const seen = new Set<string>()
    const pending = [path.resolve(root, filename)]
    while (pending.length) {
      const current = pending.pop()!
      if (changed.has(path.relative(root, current))) return true
      if (seen.has(current)) continue
      seen.add(current)
      const edges = imports(current)
      if (!edges) {
        uncertain.add(path.relative(root, current))
        return true
      }
      pending.push(...edges)
    }
    return false
  }
  return {affected, uncertain}
}

function literalStrings(type: ts.Type): string[] | undefined {
  if (type.isStringLiteral()) return [type.value]
  if (!type.isUnion()) return
  const values = type.types.map(literalStrings)
  if (values.some(value => !value)) return
  return values.flatMap(value => value!)
}

// Only omit files whose visits all have statically known IDs. Widened strings,
// generated IDs, navigation helpers and direct page.goto calls stay in the run.
function referencedStories(file: ts.SourceFile, checker: ts.TypeChecker): string[] | undefined {
  const ids = new Set<string>()
  let unknown = false
  let visits = 0
  let importsVisit = false
  function visit(node: ts.Node) {
    if (
      ts.isIdentifier(node) &&
      node.text === 'visit' &&
      !ts.isImportSpecifier(node.parent) &&
      !(ts.isCallExpression(node.parent) && node.parent.expression === node)
    ) {
      unknown = true
    }
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'goto') unknown = true
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const name = node.moduleSpecifier.text
      if (name !== '@playwright/test' && !/\/test-helpers\/(?:storybook|themes)$/.test(name)) {
        unknown = true
      }
      if (name.endsWith('/test-helpers/storybook')) {
        const bindings = node.importClause?.namedBindings
        if (
          !bindings ||
          !ts.isNamedImports(bindings) ||
          bindings.elements.some(binding => binding.name.text !== 'visit' || binding.propertyName)
        ) {
          unknown = true
        } else {
          importsVisit = true
        }
      }
    }
    if (ts.isCallExpression(node)) {
      if (
        ts.isElementAccessExpression(node.expression) ||
        node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require')
      ) {
        unknown = true
      }
      if (ts.isIdentifier(node.expression) && node.expression.text === 'visit') {
        visits++
        const options = node.arguments[1]
        if (!options || !ts.isObjectLiteralExpression(options)) {
          unknown = true
        } else {
          const id = options.properties.find(property => property.name?.getText(file) === 'id')
          if (!id || options.properties.some(ts.isSpreadAssignment)) {
            unknown = true
          } else {
            const expression = ts.isPropertyAssignment(id) ? id.initializer : id.name
            const values = expression && literalStrings(checker.getTypeAtLocation(expression))
            if (!values?.length) unknown = true
            else for (const value of values) ids.add(value)
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return unknown || visits === 0 || !importsVisit ? undefined : [...ids]
}

export function selectTests(
  root: string,
  changes: Change[],
  stories: Story[],
  testFiles: string[],
): E2ESelection | undefined {
  const testChanges = new Set(
    changes.filter(change => testFiles.includes(change.filename)).map(change => change.filename),
  )
  const sources = changes.filter(change => !testChanges.has(change.filename))
  const unsafe = sources.find(
    change =>
      change.status !== 'M' ||
      !sourceRoot.test(change.filename) ||
      (!sourceFile.test(change.filename) && !change.filename.endsWith('.css')),
  )
  if (unsafe) return

  const changed = new Set(sources.map(change => change.filename))
  const {affected, uncertain} = storyDependencies(root)
  const globalChanges = new Map<string, boolean>()
  for (const workspace of ['react', 'styled-react']) {
    const preview = ['ts', 'tsx', 'js', 'jsx']
      .map(extension => `packages/${workspace}/.storybook/preview.${extension}`)
      .find(filename => fs.existsSync(path.resolve(root, filename)))
    globalChanges.set(workspace, changed.size > 0 && (!preview || affected(preview, changed)))
  }
  const affectedStories = new Set(
    changed.size
      ? stories
          .filter(story => {
            const workspace = /^packages\/(react|styled-react)\//.exec(story.filename)?.[1]
            return !workspace || globalChanges.get(workspace) || affected(story.filename, changed)
          })
          .map(story => story.id)
      : [],
  )
  const files = new Set(testChanges)
  if (testChanges.size) {
    for (const filename of testFiles) {
      if (affected(filename, testChanges)) files.add(filename)
    }
  }
  if (files.has(axeFile)) {
    for (const story of stories) affectedStories.add(story.id)
  }
  if (affectedStories.size) files.add(axeFile)
  if (changed.size) {
    const program = ts.createProgram(
      testFiles.map(filename => path.resolve(root, filename)),
      compilerOptions,
    )
    const checker = program.getTypeChecker()
    const knownStories = new Set(stories.map(story => story.id))
    for (const filename of testFiles) {
      if (filename === axeFile) continue
      const file = program.getSourceFile(path.resolve(root, filename))
      const references = file && referencedStories(file, checker)
      if (!references || references.some(id => !knownStories.has(id) || affectedStories.has(id))) {
        files.add(filename)
      }
    }
  }
  return {
    files: [...files].sort(),
    stories: [...affectedStories].sort(),
    reason: `${changes.length} changed file(s)${uncertain.size ? `; uncertain dependencies: ${[...uncertain].join(', ')}` : ''}`,
  }
}

function readStories(root: string): Story[] {
  const stories: Story[] = []
  for (const workspace of ['react', 'styled-react']) {
    const directory = path.join(root, 'packages', workspace)
    const index = path.join(directory, 'storybook-static/index.json')
    // AAT only builds the React Storybook.
    if (!fs.existsSync(index) && workspace === 'styled-react') continue
    const value = JSON.parse(fs.readFileSync(index, 'utf8'))
    for (const entry of Object.values(value.entries) as Array<{id: string; type: string; importPath: string}>) {
      if (entry.type !== 'story') continue
      if (typeof entry.id !== 'string' || typeof entry.importPath !== 'string')
        throw new Error('Invalid Storybook index')
      stories.push({id: entry.id, filename: path.relative(root, path.resolve(directory, entry.importPath))})
    }
  }
  if (!stories.length) throw new Error('No stories found')
  return stories
}

function main() {
  const {values} = parseArgs({options: {base: {type: 'string'}, full: {type: 'boolean'}}})
  const root = process.cwd()
  const output = '.playwright/affected-e2e.json'
  fs.mkdirSync(path.dirname(output), {recursive: true})
  // A stale selection must never survive a failed or full-suite invocation.
  fs.writeFileSync(output, JSON.stringify({fullSuite: true}))
  const base = values.base ?? process.env.E2E_BASE
  if (!base || values.full) {
    console.log('Running the full E2E suite: no comparison base, or --full requested')
    return
  }
  try {
    const revision = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${base}^{commit}`], {
      encoding: 'utf8',
    }).trim()
    const diff = execFileSync('git', ['diff', '--name-status', '--no-renames', '-z', revision, 'HEAD', '--'], {
      encoding: 'utf8',
    }).split('\0')
    const changes: Change[] = []
    for (let i = 0; i < diff.length - 1; i += 2) {
      changes.push({status: diff[i], filename: diff[i + 1]})
    }
    const testFiles = execFileSync('git', ['ls-files', '-z', 'e2e/**/*.test.ts'], {encoding: 'utf8'})
      .split('\0')
      .filter(Boolean)
    if (!testFiles.length) throw new Error('No E2E test files found')
    const selection = selectTests(root, changes, readStories(root), testFiles)
    if (!selection) {
      console.log('Running the full E2E suite: global, asset, added, deleted, or unrecognized file changes')
      return
    }
    const summary = `Selected ${selection.files.length}/${testFiles.length} E2E files and ${selection.stories.length} AAT story IDs (${selection.reason})`
    console.log(summary)
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
    fs.writeFileSync(output, JSON.stringify(selection, null, 2))
  } catch (error) {
    console.warn('Running the full E2E suite: dependency selection failed', error)
  }
}

if (import.meta.main) main()
