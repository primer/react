#!/usr/bin/env node
// Deterministic evidence for the component API rubric. See
// .agents/skills/component-api-design/references/rubric.md#check-script
import {execFileSync} from 'node:child_process'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {renderCatalog} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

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

function docsFiles(repoRoot) {
  const walk = dir =>
    readdirSync(dir).flatMap(name => {
      const full = path.join(dir, name)
      return statSync(full).isDirectory() ? walk(full) : [full]
    })
  return walk(path.join(repoRoot, 'packages/react/src'))
    .filter(file => file.endsWith('.docs.json'))
    .sort()
}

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

export const harnessFile = 'packages/react/src/__tests__/component-api-merge.test.tsx'

const couplingPatterns = [
  // React.Children.map(children, ...) and the other Children helpers
  {label: 'Children traversal', pattern: /\b(?:React\.)?Children\.(?:map|forEach|toArray|count|only)\b/},
  // React.cloneElement(child, ...)
  {label: 'cloneElement', pattern: /\b(?:React\.)?cloneElement\(/},
  // child.type === Part, or isValidElement(child)
  {label: 'element type check', pattern: /\.type\s*===|\bisValidElement\b/},
]
// useSlots(...) and isSlot(...) slot lookups
const slotPattern = /\buseSlots\(|\bisSlot\(/
// expect(container), expect(baseElement), expect(document.body), expect(asFragment()) or expect(render(...))
const catchAllSnapshot = /expect\(\s*(?:container|baseElement|document\.body|asFragment\(\)|render\()/
// .toMatchSnapshot( or .toMatchInlineSnapshot(
const snapshotCall = /\.toMatch(?:Inline)?Snapshot\(/

function isTestFile(file) {
  return /\.(test|spec)\.[jt]sx?$/.test(file) || file.split(path.sep).includes('__tests__')
}

function isSourceFile(file) {
  return /\.[jt]sx?$/.test(file) && !isTestFile(file) && !/\.(stories|figma|docs)\.[jt]sx?$|\.d\.ts$/.test(file)
}

function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return name === 'node_modules' ? [] : walk(full)
    return [full]
  })
}

// Directories under src that hold several entry points' re-exports, not one component.
const bucketDirs = new Set(['deprecated', 'experimental', 'next'])

// Each documented component's directory, from its docs.json. A deprecated entry yields to a current
// one with the same name, so `Tooltip` resolves to the TooltipV2 directory.
export function documentedComponents(srcRoot) {
  const found = new Map()
  if (!existsSync(srcRoot)) return found
  for (const file of docsFiles(path.resolve(srcRoot, '../../..'))) {
    const dir = path.dirname(file)
    if (dir === srcRoot || bucketDirs.has(path.relative(srcRoot, dir))) continue
    const {name, status} = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof name !== 'string') continue
    const previous = found.get(name)
    if (!previous || (previous.status === 'deprecated' && status !== 'deprecated')) found.set(name, {dir, status})
  }
  return found
}

export function findComponentDir(srcRoot, component) {
  const documented = documentedComponents(srcRoot).get(component)
  if (documented) return documented.dir
  for (const candidate of [component, path.join('experimental', component), path.join('next', component)]) {
    const dir = path.join(srcRoot, candidate)
    if (existsSync(dir) && statSync(dir).isDirectory()) return dir
  }
  return null
}

// Replaces comments with spaces and keeps line breaks, so line numbers still match. TypeScript's
// parser finds the comments, so `//` in JSX text, strings or regular expressions stays. It loads
// lazily because the plan job runs without dependencies.
export function blankComments(source, fileName = 'source.tsx') {
  const ts = createRequire(import.meta.url)('typescript')
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true)
  const comments = new Map()
  const collect = node => {
    if (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode) return
    const children = node.getChildren(sourceFile)
    if (children.length > 0) {
      for (const child of children) collect(child)
      return
    }
    // JSX text has no trivia: `//` there is text.
    if (node.kind === ts.SyntaxKind.JsxText) return
    // Comments before a token: those on the previous token's line, then the rest.
    for (const range of [
      ...(ts.getTrailingCommentRanges(source, node.pos) ?? []),
      ...(ts.getLeadingCommentRanges(source, node.pos) ?? []),
    ])
      comments.set(range.pos, range.end)
  }
  collect(sourceFile)
  let out = source
  for (const [pos, end] of comments)
    out = `${out.slice(0, pos)}${out.slice(pos, end).replace(/[^\n]/g, ' ')}${out.slice(end)}`
  return out
}

function lineMatches(files, pattern, repoRoot, {skipComments = false} = {}) {
  const matches = []
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    const text = skipComments ? blankComments(source, file) : source
    for (const [index, line] of text.split('\n').entries()) {
      if (pattern.test(line)) matches.push(`${path.relative(repoRoot, file)}:${index + 1}`)
    }
  }
  return matches
}

function list(items, limit = 6) {
  if (items.length <= limit) return items.join(', ')
  return `${items.slice(0, limit).join(', ')} and ${items.length - limit} more`
}

function row(id, verdict, evidence, reason) {
  return {id, verdict, evidence, ...(reason ? {reason} : {})}
}

// The harness records its results in the test meta of the Vitest JSON report.
function reportMeta(report, key) {
  return (report?.testResults ?? []).flatMap(file =>
    (file.assertionResults ?? []).map(test => test.meta?.[key]).filter(Boolean),
  )
}

export function readHarness(report, component) {
  return reportMeta(report, 'componentApiHarness').filter(entry => entry.component === component)
}

// A docs.json's entries for one component: the root (when the file is named for it) and each
// `<Component>.<Part>` subcomponent.
function docsEntries(file, component) {
  const docs = JSON.parse(readFileSync(file, 'utf8'))
  const subcomponents = (docs.subcomponents ?? []).filter(sub => sub.name.startsWith(`${component}.`))
  if (docs.name !== component && subcomponents.length === 0) return null
  return {
    file,
    docs,
    entries: [
      ...(docs.name === component ? [{name: component, props: docs.props ?? []}] : []),
      ...subcomponents.map(sub => ({name: sub.name, props: sub.props ?? []})),
    ],
  }
}

export function readDocs(files, component) {
  for (const file of files) {
    const docs = docsEntries(file, component)
    if (docs?.docs.name === component) return docs
  }
  return null
}

// Parts from doc-gen, or from docs.json subcomponents when doc-gen has no record.
export function findParts(component, record, docs) {
  if (record) return {source: 'doc-gen', parts: record.parts.map(name => ({name}))}
  const parts = (docs?.entries ?? []).slice(1).map(entry => ({name: entry.name.slice(component.length + 1)}))
  return {source: 'docs.json', parts}
}

const defined = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined))

// Props for the root and each part. doc-gen (TypeScript) fields win when set and docs.json fills the
// rest, including props TypeScript declares in node_modules (`ref`, `className`), which doc-gen skips.
export function componentEntries(component, parts, record, docs) {
  const names = [component, ...parts.map(part => `${component}.${part.name}`)]
  for (const entry of docs?.entries ?? []) if (!names.includes(entry.name)) names.push(entry.name)
  return names.map(name => {
    const documented = docs?.entries.find(entry => entry.name === name)?.props ?? []
    const byName = new Map(documented.map(prop => [prop.name, {...prop, docsType: prop.type}]))
    for (const prop of record?.props?.[name] ?? []) byName.set(prop.name, {...byName.get(prop.name), ...defined(prop)})
    return {name, props: [...byName.values()]}
  })
}

const documents = (entry, name) => entry.props.some(prop => prop.name === name)
const propCount = differences => `${differences.length} prop${differences.length === 1 ? '' : 's'}`
const ownParts = (component, parts) => [component, ...parts.map(part => `${component}.${part.name}`)]

// PART-DOCS: every part doc-gen finds has a docs.json entry. doc-gen's prop comparison is evidence.
export function checkDocs(component, parts, docs, repoRoot, record) {
  if (!docs) return row('PART-DOCS', 'GAP', `No docs.json for ${component}.`)
  const file = path.relative(repoRoot, docs.file)
  const documented = new Set(docs.entries.map(entry => entry.name))
  const missing = ownParts(component, parts).filter(name => !documented.has(name))
  if (missing.length > 0) return row('PART-DOCS', 'GAP', `${file} has no subcomponent entry for ${list(missing)}.`)
  const thin = docs.entries
    .filter(entry => !documents(entry, 'as') && !documents(entry, 'ref'))
    .map(entry => entry.name)
  const differences = (record?.propDifferences ?? []).filter(item => !item.inherited)
  const drift = record
    ? ` doc-gen: ${propCount(differences)} differ from TypeScript${
        differences.length
          ? ` (${list(
              differences.map(item => `${item.entry}.${item.prop}`),
              4,
            )})`
          : ''
      }.`
    : ''
  return row(
    'PART-DOCS',
    'UNRESOLVED',
    `${file} lists ${parts.length === 0 ? 'the root' : `the root and ${parts.length} parts`}.${thin.length ? ` No \`as\` or \`ref\` documented for ${list(thin)}.` : ''}${drift}`,
    'A reviewer checks each entry for the default element, prop and ref target, as/render, and semantics',
  )
}

export function checkStyle(cssFiles, repoRoot) {
  if (cssFiles.length === 0)
    return row('STYLE-01', 'N/A', 'No component CSS Modules.', 'The component has no CSS Modules')
  // @layer primer.components.<Name>
  const missing = cssFiles.filter(file => !/@layer\s+primer\.components\./.test(readFileSync(file, 'utf8')))
  const names = files => files.map(file => path.relative(repoRoot, file))
  if (missing.length === 0) return row('STYLE-01', 'PASS', `All CSS Modules declare @layer: ${list(names(cssFiles))}.`)
  return row('STYLE-01', 'GAP', `No @layer primer.components.* in ${list(names(missing))}.`)
}

export function checkSnapshots(testFiles, repoRoot) {
  if (testFiles.length === 0) return row('SNAPSHOT-01', 'N/A', 'No test files.', 'The component has no tests')
  const snapshots = lineMatches(testFiles, snapshotCall, repoRoot)
  const catchAll = lineMatches(testFiles, catchAllSnapshot, repoRoot).filter(location => snapshots.includes(location))
  if (catchAll.length > 0) return row('SNAPSHOT-01', 'GAP', `Render-tree snapshots at ${list(catchAll)}.`)
  return row(
    'SNAPSHOT-01',
    'PASS',
    snapshots.length === 0 ? 'No snapshot assertions.' : `Snapshots target single elements: ${list(snapshots)}.`,
  )
}

export function checkWrapperSafety(sourceFiles, repoRoot) {
  const found = couplingPatterns.flatMap(({label, pattern}) =>
    lineMatches(sourceFiles, pattern, repoRoot).map(location => `${label} ${location}`),
  )
  const slots = lineMatches(sourceFiles, slotPattern, repoRoot)
  const slotNote = slots.length > 0 ? ` Slot lookups are allowed: ${list(slots, 4)}.` : ''
  if (found.length === 0)
    return row('WRAPPER-SAFE', 'PASS', `No Children traversal, cloneElement or type checks.${slotNote}`)
  return row(
    'WRAPPER-SAFE',
    'UNRESOLVED',
    `Parent-child coupling: ${list(found, 8)}.${slotNote}`,
    'A reviewer decides whether each one walks consumer children and is required',
  )
}

// PART-NAMES lists each part and the other components that use the same name. The reviewer
// compares them with the component's row in the ADR-026 appendix.
export function checkPartNames(component, parts, docGen) {
  if (parts.length === 0) return row('PART-NAMES', 'N/A', 'No public parts.', 'The component has no parts')
  const users = name => [
    ...new Set(
      (docGen?.components ?? [])
        .filter(record => record.name !== component && record.parts?.includes(name))
        .map(record => record.name),
    ),
  ]
  const described = parts.map(part => {
    const others = users(part.name)
    return `\`${part.name}\` (${others.length ? `also ${list(others, 3)}` : 'only here'})`
  })
  return row(
    'PART-NAMES',
    'UNRESOLVED',
    `Parts: ${described.join(', ')}.`,
    `A reviewer compares the parts with the ${component} row of the ADR-026 part-name appendix`,
  )
}

export function checkRender(entries) {
  const documented = entries.filter(entry => documents(entry, 'render')).map(entry => entry.name)
  if (documented.length === 0) return row('PART-RENDER', 'GAP', 'No part has a `render` prop.')
  return row(
    'PART-RENDER',
    'UNRESOLVED',
    `\`render\` prop on ${list(documented)}.`,
    'A reviewer confirms element and function forms on every rendered part',
  )
}

// API-01: no `sx` or `theme` props. The harness adds the root `ref` result, so without it the row is
// not measured.
export function checkApiProps(entries) {
  const found = entries.flatMap(entry =>
    entry.props.filter(prop => ['sx', 'theme'].includes(prop.name)).map(prop => `${entry.name}.${prop.name}`),
  )
  if (found.length > 0) return row('API-01', 'GAP', `Props include ${list(found)}.`)
  return row('API-01', 'NOT MEASURED', 'No `sx` or `theme` props.', 'The harness checks that the root forwards `ref`')
}

// EXPORT-01 from the names each public entry exports in TypeScript.
export function checkExports(component, docGen) {
  if (!docGen?.exports) return row('EXPORT-01', 'NOT MEASURED', 'No entry exports from doc-gen.', 'Run doc-gen')
  const found = Object.entries(docGen.exports)
    .filter(([, names]) => names.includes(component))
    .map(([entry]) => entry)
  if (found.length === 0) return row('EXPORT-01', 'GAP', `${component} is not exported from a public entry.`)
  return row('EXPORT-01', 'PASS', `Exported from ${list(found)}.`)
}

export function checkTypes({run, repoRoot}) {
  if (!run) return row('TYPE-01', 'NOT MEASURED', 'Type check not run.', 'Pass --type-check to run it')
  try {
    execFileSync('npx', ['tsc', '--noEmit', '-p', 'packages/react'], {cwd: repoRoot, stdio: 'pipe'})
    return row('TYPE-01', 'PASS', '`npx tsc --noEmit -p packages/react` exited 0.')
  } catch (error) {
    const firstError =
      String(error.stdout ?? '')
        .split('\n')
        .find(Boolean) ?? 'tsc failed'
    return row('TYPE-01', 'GAP', `tsc failed: ${firstError}`)
  }
}

export function checkStructure(srcRoot, componentDir, component) {
  const relative = path.relative(srcRoot, componentDir).split(path.sep).join('/')
  const allowed = [component, `experimental/${component}`, `next/${component}`]
  // PascalCase component name
  if (/^[A-Z][A-Za-z0-9]*$/.test(component) && allowed.includes(relative))
    return row('STRUCTURE-01', 'PASS', `Component directory is src/${relative}.`)
  return row('STRUCTURE-01', 'GAP', `Component directory is src/${relative}.`)
}

function evidenceRow(id, sourceFiles, repoRoot, {pattern, none, label, pass, skipComments}) {
  const found = lineMatches(sourceFiles, pattern, repoRoot, {skipComments})
  if (found.length === 0) {
    const passing = pass ? lineMatches(sourceFiles, pass.pattern, repoRoot, {skipComments}) : []
    if (passing.length > 0) return row(id, 'PASS', `${pass.label}: ${list(passing, 4)}.`)
    return row(id, 'N/A', `No ${label} in ${sourceFiles.length} source files.`, none)
  }
  return row(id, 'UNRESOLVED', `${label}: ${list(found, 6)}.`, 'A reviewer checks each location against the rule')
}

export function checkCustomElements(sourceFiles, repoRoot) {
  return evidenceRow('CUSTOM-ELEMENT-01', sourceFiles, repoRoot, {
    // customElements.define, the Lit React bridge, or a <tag-name> in JSX
    pattern: /customElements\.define|@lit-labs\/react|\bcreateComponent\(|<[a-z]+-[a-z-]+[\s/>]/,
    label: 'custom element use',
    none: 'The component renders no custom element',
  })
}

export function checkWarnings(sourceFiles, repoRoot) {
  return evidenceRow('WARN-01', sourceFiles, repoRoot, {
    // console.warn( or console.error(
    pattern: /\bconsole\.(?:warn|error)\(/,
    label: 'console.warn or console.error calls',
    none: 'The component emits no development warnings',
    // warning( from utils/warning
    pass: {pattern: /\bwarning\(/, label: 'Warnings use warning()'},
  })
}

export function checkResponsive(sourceFiles, repoRoot) {
  return evidenceRow('RESP-01', sourceFiles, repoRoot, {
    pattern: /\buseResponsiveValue\(/,
    label: 'useResponsiveValue calls',
    none: 'The component has no responsive props',
    pass: {pattern: /\bgetResponsiveAttributes\(/, label: 'Responsive props use getResponsiveAttributes()'},
  })
}

export function checkLiveRegions(sourceFiles, repoRoot) {
  return evidenceRow('LIVE-01', sourceFiles, repoRoot, {
    // aria-live, or role="status" / role="alert"
    pattern: /aria-live|role=["'{]+(?:status|alert)\b/,
    label: 'own live regions',
    none: 'The component announces nothing',
    // Doc comments often mention `aria-live` to explain the built-in announcement.
    skipComments: true,
    // AriaStatus, AriaAlert or announce from the shared live region
    pass: {pattern: /\b(?:AriaStatus|AriaAlert|announce)\b/, label: 'Announcements use the shared live region'},
  })
}

// CHILD-01 is a judgment call. The script lists the content props a reviewer needs to look at.
export function checkChildren(entries) {
  const found = entries.flatMap(entry =>
    entry.props
      // ReactNode, ReactElement or JSX.Element in the TypeScript or documented type
      .filter(
        prop =>
          prop.name !== 'children' &&
          /\bReactNode\b|\bReactElement\b|JSX\.Element/.test(`${prop.type ?? ''} ${prop.docsType ?? ''}`),
      )
      .map(prop => `${entry.name}.${prop.name}`),
  )
  if (found.length === 0) return row('CHILD-01', 'PASS', 'No content props other than `children`.')
  return row(
    'CHILD-01',
    'UNRESOLVED',
    `Props that take React content: ${list(found, 8)}.`,
    'A reviewer decides whether each prop places free-form content or a Primer-positioned visual',
  )
}

// Shared prop concepts and the values the prop naming guide allows.
const sizeScale = new Set(['xsmall', 'small', 'medium', 'large', 'xlarge'])
const booleanConcepts = ['open', 'defaultOpen', 'disabled', 'loading', 'selected', 'expanded']
const sharedConcepts = ['size', 'variant', ...booleanConcepts]

// The values of a string-literal union: 'small' | "medium" gives ['small', 'medium']
const quoted = type => [...(type ?? '').matchAll(/'([^']+)'|"([^"]+)"/g)].map(match => match[1] ?? match[2])
// TypeScript can print an alias such as `Size`. Then the docs.json type gives the values.
const literalValues = prop => (quoted(prop.type).length ? quoted(prop.type) : quoted(prop.docsType))
const cleanDefault = value => String(value ?? '').replace(/^['"]|['"]$/g, '')
const normalizeType = type => (type ?? '').replace(/\s+/g, ' ').trim()

// Rules from the prop naming guide. Each returns a GAP message.
function guideViolations(where, prop) {
  const violations = []
  // isOpen, defaultIsOpen
  if (/^(?:is|defaultIs)[A-Z]/.test(prop.name) && normalizeType(prop.type) === 'boolean')
    violations.push(`${where} uses an \`is\` prefix for state`)
  if (prop.name === 'size') {
    const values = literalValues(prop)
    const outside = values.filter(value => !sizeScale.has(value))
    if (outside.length > 0)
      violations.push(`${where} uses ${outside.map(v => `'${v}'`).join(', ')} outside the size scale`)
    const fallback = cleanDefault(prop.defaultValue)
    if (values.includes('medium') && fallback && fallback !== 'medium')
      violations.push(`${where} defaults to '${fallback}' instead of 'medium'`)
  }
  if (prop.name === 'variant') {
    const sizes = literalValues(prop).filter(value => sizeScale.has(value))
    if (sizes.length > 0) violations.push(`${where} uses size values (${sizes.join(', ')})`)
  }
  return violations
}

// A boolean concept with a different type from every other component that uses it.
function peerDifference(where, prop, peers) {
  const mine = normalizeType(prop.type)
  if (!booleanConcepts.includes(prop.name) || !mine || mine === 'boolean' || peers.length === 0) return null
  if (peers.every(peer => normalizeType(peer.type) === 'boolean'))
    return `${where} is \`${mine}\`; other components use \`boolean\``
  return null
}

// NAMES-DEFAULTS first pass. Guide violations are a GAP. Differences from other components are
// listed for a reviewer. The shape of `on*` callbacks belongs to STATE-CALLBACK.
export function checkNamesDefaults(component, entries, others) {
  if (entries.every(entry => entry.props.length === 0))
    return row('NAMES-DEFAULTS', 'NOT MEASURED', 'No props from doc-gen or docs.json.', 'Nothing to compare')
  const gaps = []
  const review = []
  for (const entry of entries) {
    const names = new Set(entry.props.map(prop => prop.name))
    for (const prop of entry.props) {
      const where = `${entry.name}.${prop.name}`
      gaps.push(...guideViolations(where, prop))
      if (!sharedConcepts.includes(prop.name)) continue
      const peers = others.flatMap(other => other.props.filter(peer => peer.name === prop.name))
      const difference = peerDifference(where, prop, peers)
      if (difference) review.push(difference)
    }
    if (names.has('open') && !names.has('onOpenChange') && (names.has('onOpen') || names.has('onClose')))
      review.push(`${entry.name} pairs \`open\` with \`onOpen\`/\`onClose\` instead of \`onOpenChange\``)
  }
  if (gaps.length > 0)
    return row('NAMES-DEFAULTS', 'GAP', `${list(gaps, 4)}.${review.length ? ` Also review: ${list(review, 3)}.` : ''}`)
  if (review.length > 0)
    return row(
      'NAMES-DEFAULTS',
      'UNRESOLVED',
      `${list(review, 4)}.`,
      'A reviewer decides whether each difference is intended',
    )
  return row('NAMES-DEFAULTS', 'PASS', `Shared props on ${component} match the naming guide and other components.`)
}

const mergeChecks = [
  'MERGE-HANDLER',
  'MERGE-HANDLER-ORDER',
  'MERGE-CLASS',
  'MERGE-STYLE-ATTR',
  'MERGE-REF',
  'SELECTOR-01',
  'ACCESS-01',
]

function describe(results) {
  return list(
    results.map(result => `${result.part} ${result.detail}`),
    4,
  )
}

// One audit row from the harness results for every part.
function harnessRow(id, results) {
  const result = {id}
  const by = verdict => results.filter(entry => entry.verdict === verdict)
  const [failed, passed, notApplicable, missing, unobserved, unresolved] = [
    'fail',
    'pass',
    'n/a',
    'not rendered',
    'not observed',
    'unresolved',
  ].map(by)
  const evidence = `${harnessFile}: ${describe([...failed, ...unresolved, ...passed, ...notApplicable, ...unobserved])}.`
  if (failed.length > 0) return {...result, verdict: 'GAP', evidence}
  if (unresolved.length > 0)
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence,
      reason:
        id === 'MERGE-HANDLER' && unresolved.every(entry => /not observed/.test(entry.detail))
          ? "The harness sees only the consumer handler. A reviewer confirms Primer attaches no handler to that event, or that the consumer's replaces it"
          : 'A reviewer checks the parts the harness could not decide',
    }
  if (passed.length === 0 && unobserved.length > 0)
    return {
      ...result,
      verdict: 'NOT MEASURED',
      evidence,
      reason:
        id === 'ACCESS-01'
          ? 'No part exposes a role the harness can see, for example a closed overlay. A reviewer checks the open state'
          : 'No part shows which handler ran first',
    }
  // ACCESS-01 is never N/A: the harness only shows that it could not check a part.
  if (passed.length === 0 && missing.length === 0 && id === 'ACCESS-01')
    return {...result, verdict: 'NOT MEASURED', evidence, reason: 'No part renders an element the harness can check'}
  if (passed.length === 0 && missing.length === 0)
    return {...result, verdict: 'N/A', evidence, reason: 'No part renders an element of its own'}
  if (passed.length === 0)
    return {
      ...result,
      verdict: 'NOT MEASURED',
      evidence: `${harnessFile}: ${describe(missing)}.`,
      reason: 'The harness rendered no part for this check',
    }
  const missingNote = missing.length ? ` Not measured: ${describe(missing)}.` : ''
  if (id === 'ACCESS-01')
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence: `${evidence}${missingNote}`,
      reason: 'Roles, names and ID references pass. A reviewer checks keyboard and focus coverage in the tests',
    }
  if (missing.length > 0)
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence: `${evidence}${missingNote}`,
      reason: 'Check by hand the parts that neither the Default nor the Default (With Parts) story renders',
    }
  return {...result, verdict: 'PASS', evidence}
}

// PARTS-STORY: a part the harness found in neither story. The root always renders in `Default`.
function partsStoryRow(component, entries) {
  const parts = entries.filter(entry => entry.part !== component)
  if (entries.length === 0)
    return row(
      'PARTS-STORY',
      'NOT MEASURED',
      `No harness case for ${component}.`,
      `Run ${harnessFile} for ${component} and pass --harness`,
    )
  if (parts.length === 0) return row('PARTS-STORY', 'N/A', `${harnessFile}: ${component} has no parts.`, 'No parts')
  const missing = parts.filter(entry => entry.results.some(result => result.verdict === 'not rendered'))
  if (missing.length === 0)
    return row('PARTS-STORY', 'PASS', `${harnessFile}: the graded stories render ${list(parts.map(p => p.part))}.`)
  return row(
    'PARTS-STORY',
    'GAP',
    `${harnessFile}: neither \`Default (With Parts)\` nor \`Default\` renders ${list(missing.map(p => p.part))}. Fix: add a \`Default (With Parts)\` story that composes the parts.`,
  )
}

// Replaces rows with harness results. Without a harness case, SELECTOR-01 and ACCESS-01 are not measured.
export function applyHarness(checks, component, entries) {
  const results = new Map()
  for (const entry of entries)
    for (const result of entry.results) {
      if (!results.has(result.check)) results.set(result.check, [])
      results.get(result.check).push({...result, part: entry.part})
    }
  const merged = [...checks, partsStoryRow(component, entries)]
  for (const id of mergeChecks) if (results.has(id)) merged.push(harnessRow(id, results.get(id)))
  for (const id of ['SELECTOR-01', 'ACCESS-01'])
    if (!merged.some(check => check.id === id))
      merged.push(
        row(
          id,
          'NOT MEASURED',
          `No harness case for ${component}.`,
          `Run ${harnessFile} for ${component} and pass --harness`,
        ),
      )
  const rootRef = results.get('MERGE-REF')?.find(result => result.part === component)
  const api = merged.findIndex(check => check.id === 'API-01')
  if (api !== -1 && rootRef && merged[api].verdict === 'NOT MEASURED') {
    const base = merged[api].evidence
    const refText = {
      pass: 'The root forwards `ref`.',
      fail: 'The root does not forward `ref`.',
      'n/a': 'The root renders no element, so `ref` does not apply.',
    }[rootRef.verdict]
    if (refText) {
      const rest = {...merged[api]}
      delete rest.reason
      merged[api] = {
        ...rest,
        verdict: rootRef.verdict === 'fail' ? 'GAP' : 'PASS',
        evidence: `${base} ${refText}`,
      }
    }
  }
  return merged
}

// PART-AS from the props. The harness verifies the swap on every part that takes `as`.
export function checkAs(component, parts, entries, harness = []) {
  const targets = ownParts(component, parts)
  const withAs = entries
    .filter(entry => targets.includes(entry.name) && documents(entry, 'as'))
    .map(entry => entry.name)
  const without = targets.filter(name => !withAs.includes(name))
  const swaps = harness.flatMap(entry =>
    entry.results.filter(result => result.check === 'PART-AS').map(result => ({...result, part: entry.part})),
  )
  if (swaps.length > 0) {
    const swapRow = harnessRow('PART-AS', swaps)
    if (swapRow.verdict === 'GAP' || (without.length === 0 && swapRow.verdict === 'PASS')) return swapRow
  }
  const verified = swaps.length > 0 ? ` ${harnessRow('PART-AS', swaps).evidence}` : ''
  return row(
    'PART-AS',
    'UNRESOLVED',
    `${withAs.length ? `\`as\` prop on ${list(withAs)}.` : 'No part has an `as` prop.'}${without.length ? ` No \`as\` prop on ${list(without)}.` : ''}${verified}`,
    without.length
      ? 'A reviewer checks each part without an `as` prop: a part that renders its own element is a PART-AS gap'
      : `Run ${harnessFile} and pass --harness to verify the swap`,
  )
}

function gitSha(repoRoot) {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
  }
}

export async function runChecks({component, repoRoot, typeCheck = false, harnessReport, docGen}) {
  const srcRoot = path.join(repoRoot, 'packages/react/src')
  const componentDir = findComponentDir(srcRoot, component)
  if (!componentDir)
    throw new Error(`No component directory for ${component} under ${path.relative(repoRoot, srcRoot)}`)
  docGen ??= await runDocGen(repoRoot)
  const files = walk(componentDir)
  const sourceFiles = files.filter(isSourceFile)
  const testFiles = files.filter(file => isTestFile(file) && /\.[jt]sx?$/.test(file))
  const cssFiles = files.filter(file => file.endsWith('.module.css') && !file.endsWith('.stories.module.css'))
  const docs = readDocs(
    files.filter(file => file.endsWith('.docs.json')),
    component,
  )
  const record = docGenRecord(docGen, component, path.relative(repoRoot, componentDir))
  const harness = readHarness(harnessReport, component)
  const {source: partsSource, parts} = findParts(component, record, docs)
  const entries = componentEntries(component, parts, record, docs)
  const others = (docGen?.components ?? [])
    .filter(other => other !== record && !other.error)
    .flatMap(other => Object.entries(other.props).map(([name, props]) => ({name, props})))

  const checks = [
    checkDocs(component, parts, docs, repoRoot, record),
    checkWrapperSafety(sourceFiles, repoRoot),
    checkPartNames(component, parts, docGen),
    checkChildren(entries),
    checkAs(component, parts, entries, harness),
    checkRender(entries),
    checkApiProps(entries),
    checkNamesDefaults(component, entries, others),
    checkTypes({run: typeCheck, repoRoot}),
    checkExports(component, docGen),
    checkStyle(cssFiles, repoRoot),
    checkStructure(srcRoot, componentDir, component),
    checkSnapshots(testFiles, repoRoot),
  ]
  return {
    component,
    sourceSha: gitSha(repoRoot),
    directory: path.relative(repoRoot, componentDir),
    parts,
    partsSource,
    checks: [
      ...applyHarness(checks, component, harness),
      checkCustomElements(sourceFiles, repoRoot),
      checkWarnings(sourceFiles, repoRoot),
      checkResponsive(sourceFiles, repoRoot),
      checkLiveRegions(sourceFiles, repoRoot),
    ],
  }
}

const repoRootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const flag = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
  const readJson = file => (file ? JSON.parse(readFileSync(file, 'utf8')) : undefined)
  const harnessReport = readJson(flag('--harness'))
  const component = args.find(
    (arg, index) => !arg.startsWith('--') && !['--harness', '--doc-gen'].includes(args[index - 1]),
  )
  if (!component) {
    process.stderr.write(
      'Usage: node script/component-api-checks.mjs <Component|catalog|doc-gen|docs-mismatches|positional-callbacks> [--type-check] [--harness <vitest-report.json>] [--doc-gen <doc-gen.json>]\n',
    )
    process.exit(2)
  }
  if (component === 'catalog') {
    process.stdout.write(renderCatalog())
    process.exit(0)
  }
  const docGen = readJson(flag('--doc-gen')) ?? (await runDocGen(repoRootDir))
  const commands = {
    'doc-gen': () => docGen,
    'docs-mismatches': () => docsMismatches(docGen),
    'positional-callbacks': () => positionalCallbacks(docGen),
  }
  const result = commands[component]
    ? commands[component]()
    : await runChecks({
        component,
        repoRoot: repoRootDir,
        typeCheck: args.includes('--type-check'),
        harnessReport,
        docGen,
      })
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}
