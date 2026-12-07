// doc-gen source: parts and props for every docs.json, and repository-wide summaries from them.
import path from 'node:path'
import {readFileSync} from 'node:fs'
import {docsFiles} from './structure.mjs'

// Parts and props for every docs.json from the built @primer/doc-gen
// (`npm run build --workspace @primer/doc-gen`).
const importPathEntries = {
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

export const propIssueKinds = [
  'missingInDocs',
  'missingInTS',
  'mismatchedType',
  'mismatchedRequired',
  'mismatchedDefaultValue',
  'missingJSDoc',
]

const plainProps = props =>
  Object.values(props ?? {})
    .filter(Boolean)
    .map(({name, type, required, defaultValue, description}) => ({name, type, required, defaultValue, description}))

// A difference is `inherited` when docs.json omits a prop that another documented component
// declares and this component forwards untouched. See the rubric's check script section.
const differences = (entry, summary, isInherited) =>
  Object.values(summary)
    .map(result => {
      const issues = propIssueKinds.filter(kind => result[kind])
      const difference = {entry, prop: result.name, issues}
      if (issues.includes('missingInDocs') && isInherited(result.name)) difference.inherited = true
      return difference
    })
    .filter(result => result.issues.length > 0)

// The directory of the nearest docs.json at or above `file`, within packages/react/src.
function docsDirFor(file, docsDirs, srcDir) {
  for (let dir = path.dirname(file); dir.startsWith(srcDir); dir = path.dirname(dir)) if (docsDirs.has(dir)) return dir
  return null
}

// Prop names the component intercepts: every name destructured in its directory's source files.
function destructuredNames(ts, program, dir) {
  const names = new Set()
  const visit = node => {
    if (ts.isBindingElement(node)) names.add((node.propertyName ?? node.name).getText())
    ts.forEachChild(node, visit)
  }
  for (const source of program.getSourceFiles())
    if (path.dirname(source.fileName) === dir && !/\.(test|stories)\./.test(source.fileName)) visit(source)
  return names
}

// A TypeScript prop is inherited when it's declared under another component's docs.json directory and
// this component doesn't destructure it. doc-gen already drops props from @types/react and the DOM lib.
const inheritedProps = (tsProps, ownDir, intercepted, docsDirs, srcDir) => name => {
  const declaredIn = tsProps?.[name]?.source?.fileName
  const owner = declaredIn && docsDirFor(path.resolve(declaredIn), docsDirs, srcDir)
  return Boolean(owner) && owner !== ownDir && !intercepted.has(name)
}

// The names each public entry exports, read from the same TypeScript program doc-gen uses.
function entryExports(program, repoRoot) {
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
export async function runDocGen(repoRoot) {
  const {createComparisonSummary, deriveDocs, getTSProgram, parseTypeInfo} = await import('@primer/doc-gen')
  const {default: ts} = await import('typescript')
  const program = getTSProgram(path.join(repoRoot, 'packages/react'))
  const srcDir = path.join(repoRoot, 'packages/react/src')
  const files = docsFiles(repoRoot)
  const docsDirs = new Set(files.map(file => path.dirname(file)))
  const components = []
  for (const file of files) {
    const docs = JSON.parse(readFileSync(file, 'utf8'))
    const relative = path.relative(repoRoot, file)
    const subcomponents = docs.subcomponents ?? []
    const names = new Set([
      docs.name,
      ...subcomponents.filter(sub => sub.name.includes('.')).map(sub => sub.name.split('.')[0]),
    ])
    for (const name of names) {
      const record = {
        name,
        file: relative,
        importPath: docs.importPath ?? null,
        entry: importPathEntries[docs.importPath] ?? null,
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
        const tsParts = info.subComponents ?? {}
        record.sourceFile = path.relative(repoRoot, info.sourceFile)
        record.parts = Object.keys(tsParts)
        record.props = {[name]: plainProps(info.props)}
        for (const [part, partInfo] of Object.entries(tsParts))
          record.props[`${name}.${part}`] = plainProps(partInfo.props)
        const ownDir = path.dirname(file)
        const intercepted = destructuredNames(ts, program, ownDir)
        // Props marked `derive` are resolved from TypeScript first, as the docs build does.
        const compare = (entry, docsProps, tsInfo) =>
          differences(
            entry,
            createComparisonSummary(deriveDocs({name: entry, props: docsProps ?? []}, tsInfo).props, tsInfo),
            inheritedProps(tsInfo.props, ownDir, intercepted, docsDirs, srcDir),
          )
        record.propDifferences = [
          ...(name === docs.name ? compare(name, docs.props, info) : []),
          ...docsParts
            .filter(sub => tsParts[sub.name.slice(name.length + 1)])
            .flatMap(sub => compare(sub.name, sub.props, tsParts[sub.name.slice(name.length + 1)])),
        ]
      } catch (error) {
        record.error = String(error.message ?? error).split('\n')[0]
      }
      components.push(record)
    }
  }
  return {docGen: '@primer/doc-gen', exports: entryExports(program, repoRoot), components}
}

// The doc-gen record for a component: the one whose docs.json sits in the component directory
// (repository-relative), then the one at the main entry.
export function docGenRecord(docGen, component, componentDir) {
  const matches = (docGen?.components ?? []).filter(record => record.name === component && !record.error)
  return (
    matches.find(record => componentDir && record.file.startsWith(`${componentDir}/`)) ??
    matches.find(record => record.entry === 'main') ??
    matches[0] ??
    null
  )
}

const usable = docGen => (docGen?.components ?? []).filter(record => !record.error)

// Naming consolidation from doc-gen: distinct part names, and names only one component uses.
export function namingSummary(docGen) {
  const users = new Map()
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
export function positionalCallbacks(docGen) {
  const found = new Map()
  for (const record of usable(docGen))
    for (const [part, props] of Object.entries(record.props))
      for (const prop of props) {
        const type = prop.type.replace(/\s+/g, ' ')
        const firstArg = type.match(/^\(+\s*([^)]*)/)?.[1] ?? ''
        if (!stateCallback.test(prop.name) || !firstArg || eventOnly.test(type)) continue
        if (/^(\{|\w+\??: \{)/.test(firstArg)) continue
        found.set(`${part}.${prop.name}`, {part, prop: prop.name, type})
      }
  return [...found.values()].sort((a, b) => `${a.part}.${a.prop}`.localeCompare(`${b.part}.${b.prop}`))
}

// docs.json compared with doc-gen: parts in TypeScript but not docs.json and the reverse, plus props
// that differ from TypeScript by kind. Each docs.json describes the export at its `importPath`.
export function docsMismatches(docGen) {
  const components = []
  const propKinds = {}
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
  const errors = (docGen?.components ?? [])
    .filter(record => record.error)
    .map(({name, file, error}) => ({name, file, error}))
  const propsByComponent = propBreakdown(docGen)
  const topPropComponents = propsByComponent
    .slice(0, 10)
    .map(({component, files, total}) => ({component, files, total}))
  return {count, propDifferences, inherited, propKinds, topPropComponents, propsByComponent, components, errors}
}

// Counts by doc-gen kind for props the component owns, plus the inherited props left out of them.
const kindCounts = all => {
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
function recordParts(record) {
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
function propBreakdown(docGen) {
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
