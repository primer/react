import ts from 'typescript'
import type {AuthoredDocsFile, DocsPropInfo} from './types'
import type {TSParsedComponentInfo} from './ts-utils'

export interface DocsDiagnostic {
  component: string
  prop?: string
  field?: keyof DocsPropInfo
  rule:
    | 'prefer-derived'
    | 'redundant-override'
    | 'missing-docs'
    | 'stale-prop'
    | 'unresolved-derived-prop'
    | 'excluded-prop'
    | 'unresolved-component'
    | 'missing-component'
  message: string
}

/**
 * Compare tokens, ignoring trivia and string-literal quote style. Do not guess at aliases or assignability:
 * two assignable types can still document different APIs.
 */
function typeTokens(type: string): string {
  // The parser recognizes the literal text after a template substitution.
  const source = ts.createSourceFile('docs.ts', `type T = ${type}`, ts.ScriptTarget.Latest)
  const tokens: Array<[ts.SyntaxKind, string]> = []

  function collectTokens(node: ts.Node) {
    if (ts.isToken(node)) {
      tokens.push([node.kind, ts.isStringLiteral(node) ? node.text : node.getText(source)])
    } else if (!ts.isJSDoc(node)) {
      for (const child of node.getChildren(source)) {
        collectTokens(child)
      }
    }
  }

  collectTokens(source)
  return JSON.stringify(tokens)
}

function matchesField(field: keyof DocsPropInfo, authored: DocsPropInfo, derived: DocsPropInfo): boolean {
  if (field === 'type' && authored.type !== undefined && derived.type !== undefined) {
    return authored.type === derived.type || typeTokens(authored.type) === typeTokens(derived.type)
  }
  return authored[field] === derived[field]
}

const OVERRIDE_FIELDS = ['type', 'required', 'description', 'defaultValue', 'deprecated'] as const

function unresolvedDerivedProp(component: string, prop: string): DocsDiagnostic {
  return {
    component,
    prop,
    rule: 'unresolved-derived-prop',
    message: 'This derived prop could not be extracted. Fix the declaration or report an extractor bug.',
  }
}

export function lintDocs(authored: AuthoredDocsFile, parsed: TSParsedComponentInfo): DocsDiagnostic[] {
  const diagnostics: DocsDiagnostic[] = []
  const documentedComponents = new Set<string>()
  const components = new Map(
    [parsed, ...Object.values(parsed.subComponents ?? {})].map(component => [component.componentName, component]),
  )

  function checkComponent(docs: AuthoredDocsFile) {
    documentedComponents.add(docs.name)
    const info = components.get(docs.name)
    if (
      !info ||
      (docs.props.length > 0 &&
        Object.keys(info.props).length === 0 &&
        !info.inheritedProps?.length &&
        !info.excludedProps?.length)
    ) {
      diagnostics.push({
        component: docs.name,
        rule: 'unresolved-component',
        message: 'No TypeScript props could be resolved for this table. Check the component or helper-type mapping.',
      })
      for (const prop of docs.props) {
        if (prop.derive) {
          diagnostics.push(unresolvedDerivedProp(docs.name, prop.name))
        }
      }
    } else {
      checkProps(docs, info)
    }

    for (const subcomponent of docs.subcomponents ?? []) {
      checkComponent(subcomponent)
    }
  }

  function checkProps(docs: AuthoredDocsFile, info: TSParsedComponentInfo) {
    const documentedNames = new Set(docs.props.map(prop => prop.name))

    for (const prop of docs.props) {
      const location = {component: docs.name, prop: prop.name}
      const derived = info.props[prop.name]

      if (info.excludedProps?.includes(prop.name)) {
        diagnostics.push({
          ...location,
          rule: 'excluded-prop',
          message: 'Remove this docs row: its TypeScript declaration is marked @internal or @private.',
        })
      } else if (!derived) {
        if (prop.derive) {
          diagnostics.push(unresolvedDerivedProp(docs.name, prop.name))
        } else if (!info.inheritedProps?.includes(prop.name)) {
          diagnostics.push({
            ...location,
            rule: 'stale-prop',
            message: 'No matching TypeScript prop was found. Check for stale docs or an extractor gap.',
          })
        }
      } else if (!prop.derive) {
        if (
          prop.type !== undefined &&
          matchesField('type', prop, derived) &&
          (prop.required ?? false) === derived.required
        ) {
          diagnostics.push({
            ...location,
            rule: 'prefer-derived',
            message: 'Use derive: true and remove the matching type/required fields. Keep contextual overrides.',
          })
        }
      } else {
        for (const field of OVERRIDE_FIELDS) {
          if (prop[field] !== undefined && matchesField(field, prop, derived)) {
            diagnostics.push({
              ...location,
              field,
              rule: 'redundant-override',
              message: `Remove the ${field} override: TypeScript already supplies it.`,
            })
          }
        }
      }
    }

    for (const name of Object.keys(info.props)) {
      if (!documentedNames.has(name)) {
        diagnostics.push({
          component: docs.name,
          prop: name,
          rule: 'missing-docs',
          message: 'Document this extracted prop, or mark its declaration @internal/@private if it is not public.',
        })
      }
    }
  }

  checkComponent(authored)
  for (const component of components.keys()) {
    if (!documentedComponents.has(component)) {
      diagnostics.push({
        component,
        rule: 'missing-component',
        message: 'Add a docs table for this extracted subcomponent.',
      })
    }
  }
  return diagnostics
}

export function getDocsDiagnosticKey(file: string, diagnostic: DocsDiagnostic): string {
  return [file, diagnostic.component, diagnostic.prop ?? '', diagnostic.rule, diagnostic.field ?? ''].join(':')
}

export function parseDocsBaseline(content: string): string[] {
  const baseline: unknown = JSON.parse(content)
  if (
    !Array.isArray(baseline) ||
    !baseline.every((entry): entry is string => typeof entry === 'string') ||
    new Set(baseline).size !== baseline.length
  ) {
    throw new Error('The docs lint baseline must be an array of unique diagnostic keys.')
  }
  return baseline
}

export function compareDocsBaseline(current: string[], baseline: string[]): {added: string[]; stale: string[]} {
  const currentKeys = new Set(current)
  const baselineKeys = new Set(baseline)
  return {
    added: [...currentKeys].filter(key => !baselineKeys.has(key)).sort(),
    stale: [...baselineKeys].filter(key => !currentKeys.has(key)).sort(),
  }
}
