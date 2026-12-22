import path from 'node:path'
import {readFileSync} from 'node:fs'
import type TypeScript from 'typescript'
import type {
  createComparisonSummary,
  deriveDocs,
  getTSProgram,
  parseTypeInfo,
  PropCompareError,
} from '../../packages/doc-gen/src/index.ts'
import type {AuthoredDocsPropInfo, DocsPropInfo} from '../../packages/doc-gen/src/types.ts'
import {docsFiles} from './structure.ts'
import type {DocsMetadata} from './types.ts'

type ParsedComponent = ReturnType<typeof parseTypeInfo>

interface DocGenModule {
  createComparisonSummary: typeof createComparisonSummary
  deriveDocs: typeof deriveDocs
  getTSProgram: typeof getTSProgram
  parseTypeInfo: typeof parseTypeInfo
}

export type PropIssueKind = Exclude<keyof PropCompareError, 'name'>

export interface PropDifference {
  entry: string
  prop: string
  issues: Array<PropIssueKind>
  inherited?: boolean
}

interface DocGenMetadata {
  name: string
  file: string
  importPath?: string | null
  status?: string | null
  entry?: string | null
  docsParts?: Array<string>
  derivedProps?: Record<string, number>
}

interface DocGenDetails {
  sourceFile?: string
  parts: Array<string>
  props: Record<string, Array<DocsPropInfo>>
  propDifferences: Array<PropDifference>
}

export interface DocGenComponent extends DocGenMetadata, DocGenDetails {
  docsParts: Array<string>
  error?: never
}

interface DocGenFailure extends DocGenMetadata, Partial<DocGenDetails> {
  error: string
}

export interface DocGenOutput {
  docGen?: string
  exports?: Record<string, Array<string>>
  components: Array<DocGenComponent | DocGenFailure>
}

// Parts and props for every docs.json from the built @primer/doc-gen
// (`npm run build --workspace @primer/doc-gen`).
const importPathEntries: Record<string, string | undefined> = {
  '@primer/react': 'main',
  '@primer/react/experimental': 'experimental',
  '@primer/react/next': 'next',
  '@primer/react/deprecated': 'deprecated',
}

const entryFiles = {
  main: 'packages/react/src/index.ts',
  experimental: 'packages/react/src/experimental/index.ts',
  next: 'packages/react/src/next/index.ts',
  deprecated: 'packages/react/src/deprecated/index.ts',
}

export const propIssueKinds: ReadonlyArray<PropIssueKind> = [
  'missingInDocs',
  'missingInTS',
  'mismatchedType',
  'mismatchedRequired',
  'mismatchedDefaultValue',
  'missingJSDoc',
]

function plainProps(props: ParsedComponent['props']): Array<DocsPropInfo> {
  return Object.values(props)
    .filter(prop => prop !== undefined)
    .map(({name, type, required, defaultValue, description}) => ({name, type, required, defaultValue, description}))
}

// A difference is `inherited` when docs.json omits a prop that another documented component
// declares and this component forwards untouched.
function differences(entry: string, summary: Record<string, PropCompareError>, isInherited: (name: string) => boolean) {
  return Object.values(summary)
    .map(result => {
      const issues = propIssueKinds.filter(kind => result[kind])
      const difference: PropDifference = {entry, prop: result.name, issues}
      if (issues.includes('missingInDocs') && isInherited(result.name)) difference.inherited = true
      return difference
    })
    .filter(result => result.issues.length > 0)
}

// The directory of the nearest docs.json at or above `file`, within packages/react/src.
function docsDirFor(file: string, docsDirs: ReadonlySet<string>, srcDir: string) {
  for (let dir = path.dirname(file); dir.startsWith(srcDir); dir = path.dirname(dir)) if (docsDirs.has(dir)) return dir
  return null
}

// Prop names the component intercepts: every name destructured in its directory's source files.
function destructuredNames(ts: typeof TypeScript, program: TypeScript.Program, dir: string) {
  const names = new Set<string>()
  const visit = (node: TypeScript.Node) => {
    if (ts.isBindingElement(node)) names.add((node.propertyName ?? node.name).getText())
    ts.forEachChild(node, visit)
  }
  for (const source of program.getSourceFiles())
    if (path.dirname(source.fileName) === dir && !/\.(test|stories)\./.test(source.fileName)) visit(source)
  return names
}

// A TypeScript prop is inherited when it's declared under another component's docs.json directory and
// this component doesn't destructure it. doc-gen already drops props from @types/react and the DOM lib.
function inheritedProps(
  tsProps: ParsedComponent['props'],
  ownDir: string,
  intercepted: ReadonlySet<string>,
  docsDirs: ReadonlySet<string>,
  srcDir: string,
) {
  return (name: string) => {
    const declaredIn = tsProps[name]?.source?.fileName
    const owner = declaredIn && docsDirFor(path.resolve(declaredIn), docsDirs, srcDir)
    return Boolean(owner) && owner !== ownDir && !intercepted.has(name)
  }
}

// The names each public entry exports, read from the same TypeScript program doc-gen uses.
function entryExports(program: TypeScript.Program, repoRoot: string) {
  const checker = program.getTypeChecker()
  return Object.fromEntries(
    Object.entries(entryFiles).map(([entry, file]) => {
      const source = program.getSourceFile(path.join(repoRoot, file))
      const symbol = source && checker.getSymbolAtLocation(source)
      const names = symbol ? checker.getExportsOfModule(symbol).map(item => item.getName()) : []
      return [entry, names.sort()]
    }),
  )
}

// One record per component a docs.json describes: its `name`, plus any other `<X>.<Part>` prefix
// among its subcomponents (the DataTable docs describe Table parts).
export async function runDocGen(repoRoot: string): Promise<DocGenOutput> {
  // Load the built package at runtime without requiring its build for the root type check.
  const docGenPackage = '@primer/doc-gen'
  const docGen: DocGenModule = await import(docGenPackage)
  const {createComparisonSummary, deriveDocs, getTSProgram, parseTypeInfo} = docGen
  const {default: ts} = await import('typescript')
  const program = getTSProgram(path.join(repoRoot, 'packages/react'))
  const srcDir = path.join(repoRoot, 'packages/react/src')
  const files = docsFiles(repoRoot)
  const docsDirs = new Set(files.map(file => path.dirname(file)))
  const components: DocGenOutput['components'] = []
  for (const file of files) {
    const docs: DocsMetadata = JSON.parse(readFileSync(file, 'utf8'))
    const relative = path.relative(repoRoot, file)
    const subcomponents = docs.subcomponents ?? []
    const names = new Set([
      docs.name,
      ...subcomponents.filter(sub => sub.name.includes('.')).map(sub => sub.name.split('.')[0]),
    ])
    for (const name of names) {
      const record: DocGenMetadata & Partial<DocGenDetails> = {
        name,
        file: relative,
        importPath: docs.importPath ?? null,
        entry: importPathEntries[docs.importPath ?? ''] ?? null,
        status: docs.status ?? null,
      }
      const docsParts = subcomponents.filter(sub => sub.name.startsWith(`${name}.`))
      record.docsParts = docsParts.map(sub => sub.name.slice(name.length + 1))
      // docs.json props marked `derive` take their type, default and description from TypeScript.
      record.derivedProps = Object.fromEntries(
        [...(name === docs.name ? [{name, props: docs.props}] : []), ...docsParts].map(entry => [
          entry.name,
          (entry.props ?? []).filter(prop => prop.derive).length,
        ]),
      )
      try {
        const info = parseTypeInfo(path.dirname(file), name, program)
        const tsParts = new Map(Object.entries(info.subComponents ?? {}))
        record.sourceFile = path.relative(repoRoot, info.sourceFile)
        record.parts = [...tsParts.keys()]
        record.props = {[name]: plainProps(info.props)}
        for (const [part, partInfo] of tsParts) record.props[`${name}.${part}`] = plainProps(partInfo.props)
        const ownDir = path.dirname(file)
        const intercepted = destructuredNames(ts, program, ownDir)
        // Props marked `derive` are resolved from TypeScript first, as the docs build does.
        const compare = (
          entry: string,
          docsProps: Array<AuthoredDocsPropInfo> | undefined,
          tsInfo: ParsedComponent,
        ) => {
          return differences(
            entry,
            createComparisonSummary(deriveDocs({name: entry, props: docsProps ?? []}, tsInfo).props, tsInfo),
            inheritedProps(tsInfo.props, ownDir, intercepted, docsDirs, srcDir),
          )
        }
        record.propDifferences = [
          ...(name === docs.name ? compare(name, docs.props, info) : []),
          ...docsParts.flatMap(sub => {
            const info = tsParts.get(sub.name.slice(name.length + 1))
            return info ? compare(sub.name, sub.props, info) : []
          }),
        ]
        components.push({
          ...record,
          docsParts: record.docsParts,
          parts: record.parts,
          props: record.props,
          propDifferences: record.propDifferences,
        })
      } catch (error) {
        const message = error && typeof error === 'object' && 'message' in error ? (error.message ?? error) : error
        components.push({...record, error: String(message).split('\n')[0]})
      }
    }
  }
  return {docGen: '@primer/doc-gen', exports: entryExports(program, repoRoot), components}
}

// The doc-gen record for a component: the one whose docs.json sits in the component directory
// (repository-relative), then the one at the main entry.
export function docGenRecord(
  docGen: DocGenOutput | null | undefined,
  component: string,
  componentDir: string,
  entry?: string,
) {
  const matches = usable(docGen).filter(record => record.name === component)
  const local = matches.find(
    record => componentDir && record.file.startsWith(`${componentDir}/`) && (!entry || record.entry === entry),
  )
  if (entry) return local ?? null
  return local ?? matches.find(record => record.entry === 'main') ?? matches.at(0) ?? null
}

export function usable(docGen: DocGenOutput | null | undefined) {
  return (docGen?.components ?? []).filter((record): record is DocGenComponent => !record.error)
}

// Naming consolidation from doc-gen: distinct part names, and names only one component uses.
export function namingSummary(docGen: DocGenOutput | null | undefined) {
  const users = new Map<string, Set<string>>()
  for (const record of usable(docGen))
    for (const part of record.parts) users.set(part, new Set([...(users.get(part) ?? []), record.name]))
  const single = [...users]
    .filter(([, components]) => components.size === 1)
    .map(([name]) => name)
    .sort()
  return {partNames: users.size, singleUse: single.length, singleUseNames: single}
}

// State callbacks (`on*Change`, `onOpen`, `onClose`) whose first argument is not one object, including value-first
// callbacks such as `onChange(value, event)`. Callbacks that take only a DOM event are input handlers. They keep
// passing STATE-CALLBACK until a component agrees a migration; the nightly summary tracks the count.
const stateCallback = /^on(\w*Change|Open|Close)$/
const eventOnly = /^\(\w+\??: (React\.)?\w*Event\b[^,]*\) =>/
export function positionalCallbacks(docGen: DocGenOutput | null | undefined) {
  const found = new Map<string, {part: string; prop: string; type: string}>()
  for (const record of usable(docGen))
    for (const [part, props] of Object.entries(record.props))
      for (const prop of props) {
        const type = (prop.type ?? '').replace(/\s+/g, ' ')
        const firstArg = type.match(/^\(+\s*([^)]*)/)?.[1] ?? ''
        if (!stateCallback.test(prop.name) || !firstArg || eventOnly.test(type)) continue
        if (/^(\{|\w+\??: \{)/.test(firstArg)) continue
        found.set(`${part}.${prop.name}`, {part, prop: prop.name, type})
      }
  return [...found.values()].sort((a, b) => `${a.part}.${a.prop}`.localeCompare(`${b.part}.${b.prop}`))
}

// docs.json compared with doc-gen: parts in TypeScript but not docs.json and the reverse, plus props
// that differ from TypeScript by kind. Each docs.json describes the export at its `importPath`.
export function docsMismatches(docGen: DocGenOutput | null | undefined) {
  const components = []
  const propKinds: Partial<Record<PropIssueKind, number>> = {}
  let propDifferences = 0
  let inherited = 0
  for (const record of usable(docGen)) {
    const own = record.propDifferences.filter(item => !item.inherited)
    propDifferences += own.length
    inherited += record.propDifferences.length - own.length
    for (const difference of own) for (const kind of difference.issues) propKinds[kind] = (propKinds[kind] ?? 0) + 1
    const documented = record.docsParts.map(part => `${record.name}.${part}`)
    const inCode = record.parts.map(part => `${record.name}.${part}`)
    const inCodeNotDocs = inCode.filter(part => !documented.includes(part))
    const inDocsNotCode = documented.filter(part => !inCode.includes(part))
    if (!inCodeNotDocs.length && !inDocsNotCode.length) continue
    components.push({
      component: record.name,
      file: record.file,
      importPath: record.importPath,
      status: record.status,
      inCodeNotDocs,
      inDocsNotCode,
    })
  }
  const count = components.reduce((sum, item) => sum + item.inCodeNotDocs.length + item.inDocsNotCode.length, 0)
  const errors = (docGen?.components ?? []).flatMap(({name, file, error}) => (error ? [{name, file, error}] : []))
  const propsByComponent = propBreakdown(docGen)
  const topPropComponents = propsByComponent
    .slice(0, 10)
    .map(({component, files, total}) => ({component, files, total}))
  return {count, propDifferences, inherited, propKinds, topPropComponents, propsByComponent, components, errors}
}

// Counts by doc-gen kind for props the component owns, plus the inherited props left out of them.
function kindCounts(all: ReadonlyArray<PropDifference>) {
  const differences = all.filter(item => !item.inherited)
  return {
    total: differences.length,
    ...Object.fromEntries(
      propIssueKinds.map(kind => [kind, differences.filter(item => item.issues.includes(kind)).length]),
    ),
    inherited: all.length - differences.length,
  }
}

// One docs.json file's parts. Each part keeps its file and entry point, because a deprecated or
// experimental docs file can describe a part with the same name as the stable one.
function recordParts(record: DocGenComponent) {
  const entries = new Set([
    ...Object.keys(record.derivedProps ?? {}),
    ...record.propDifferences.map(item => item.entry),
  ])
  return [...entries].map(entry => {
    const differences = record.propDifferences.filter(item => item.entry === entry)
    return {
      entry,
      file: record.file,
      importEntry: record.entry,
      ...kindCounts(differences),
      derived: record.derivedProps?.[entry] ?? 0,
    }
  })
}

// Prop differences per component and part, counted by doc-gen kind, highest total first. Records
// that share a component name (for example a stable and a deprecated docs file) count as one component.
function propBreakdown(docGen: DocGenOutput | null | undefined) {
  const byName = Map.groupBy(usable(docGen), record => record.name)
  return [...byName]
    .map(([component, records]) => {
      const differences = records.flatMap(record => record.propDifferences)
      const parts = records
        .flatMap(recordParts)
        .sort((a, b) => b.total - a.total || a.entry.localeCompare(b.entry) || a.file.localeCompare(b.file))
      return {
        component,
        files: records.map(record => record.file).sort(),
        ...kindCounts(differences),
        derived: parts.reduce((sum, part) => sum + part.derived, 0),
        parts,
      }
    })
    .sort((a, b) => b.total - a.total || a.component.localeCompare(b.component))
}
