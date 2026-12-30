#!/usr/bin/env node
// Deterministic evidence for the component API rubric. See
// .agents/skills/component-api-design/references/rubric.md#procedure
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {renderCatalog} from './component-api/scorecard.ts'
import {
  docGenRecord,
  docsMismatches,
  importPathEntries,
  positionalCallbacks,
  runDocGen,
  usable,
} from './component-api/docgen.ts'
import type {DocGenComponent, DocGenOutput, PropDifference} from './component-api/docgen.ts'
import {applyHarness, checkAs, harnessFile, readHarness} from './component-api/harness.ts'
import type {HarnessReport} from './component-api/harness.ts'
import {runLint} from './component-api/lint.ts'
import {documents, list, ownParts, row} from './component-api/rows.ts'
import {
  checkStructure,
  documentedComponents,
  findComponent,
  isSourceFile,
  isTestFile,
  walk,
} from './component-api/structure.ts'
import type {
  CheckRow,
  ComponentDocs,
  ComponentEntry,
  ComponentPart,
  ComponentProp,
  DocsMetadata,
} from './component-api/types.ts'

export {docsMismatches, documentedComponents, harnessFile, positionalCallbacks}
export {namingSummary} from './component-api/docgen.ts'
export type {DocGenOutput} from './component-api/docgen.ts'
export type {HarnessReport} from './component-api/harness.ts'
export type {CheckRow, Verdict} from './component-api/types.ts'

export interface RunChecksOptions {
  component: string
  repoRoot: string
  typeCheck?: boolean | CheckRow
  harnessReport?: HarnessReport | null
  docGen?: DocGenOutput | null
}

// A docs.json's entries for one component: the root (when the file is named for it) and each
// `<Component>.<Part>` subcomponent.
function docsEntries(file: string, component: string): ComponentDocs | null {
  const docs: DocsMetadata = JSON.parse(readFileSync(file, 'utf8'))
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

export function readDocs(files: ReadonlyArray<string>, component: string) {
  for (const file of files) {
    const docs = docsEntries(file, component)
    if (docs?.docs.name === component) return docs
  }
  return null
}

// Parts from doc-gen, or from docs.json subcomponents when doc-gen has no record.
export function findParts(
  component: string,
  record: DocGenComponent | null,
  docs: ComponentDocs | null,
): {source: 'doc-gen' | 'docs.json'; parts: Array<ComponentPart>} {
  if (record) return {source: 'doc-gen', parts: record.parts.map(name => ({name}))}
  const parts = (docs?.entries ?? []).slice(1).map(entry => ({name: entry.name.slice(component.length + 1)}))
  return {source: 'docs.json', parts}
}

function defined(object: ComponentProp) {
  return Object.fromEntries<unknown>(Object.entries(object).filter(([, value]) => value !== undefined))
}

// Props for the root and each part. doc-gen (TypeScript) fields win when set and docs.json fills the
// rest, including props TypeScript declares in node_modules (`ref`, `className`), which doc-gen skips.
export function componentEntries(
  component: string,
  parts: ReadonlyArray<ComponentPart>,
  record: DocGenComponent | null,
  docs: ComponentDocs | null,
): Array<ComponentEntry> {
  const names = [component, ...parts.map(part => `${component}.${part.name}`)]
  for (const entry of docs?.entries ?? []) if (!names.includes(entry.name)) names.push(entry.name)
  return names.map(name => {
    const documented = docs?.entries.find(entry => entry.name === name)?.props ?? []
    const byName = new Map<string, ComponentProp>(documented.map(prop => [prop.name, {...prop, docsType: prop.type}]))
    for (const prop of record?.props[name] ?? []) {
      byName.set(prop.name, {...byName.get(prop.name), ...defined(prop), name: prop.name})
    }
    return {name, props: [...byName.values()]}
  })
}

function propCount(differences: ReadonlyArray<PropDifference>) {
  return `${differences.length} prop${differences.length === 1 ? '' : 's'}`
}

// PART-DOCS: every part doc-gen finds has a docs.json entry. doc-gen's prop comparison is evidence.
export function checkDocs(
  component: string,
  parts: ReadonlyArray<ComponentPart>,
  docs: ComponentDocs | null,
  repoRoot: string,
  record: DocGenComponent | null,
) {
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

// PART-NAMES lists each part and the other components that use the same name. The reviewer
// compares them with the component's row in the ADR-026 appendix.
export function checkPartNames(
  component: string,
  parts: ReadonlyArray<ComponentPart>,
  docGen: DocGenOutput | null | undefined,
) {
  if (parts.length === 0) return row('PART-NAMES', 'N/A', 'No public parts.', 'The component has no parts')
  const users = (name: string) => {
    return [
      ...new Set(
        (docGen?.components ?? [])
          .filter(record => record.name !== component && record.parts?.includes(name))
          .map(record => record.name),
      ),
    ]
  }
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

export function checkRender(entries: ReadonlyArray<ComponentEntry>) {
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
export function checkApiProps(entries: ReadonlyArray<ComponentEntry>) {
  const found = entries.flatMap(entry =>
    entry.props.filter(prop => ['sx', 'theme'].includes(prop.name)).map(prop => `${entry.name}.${prop.name}`),
  )
  if (found.length > 0) return row('API-01', 'GAP', `Props include ${list(found)}.`)
  return row('API-01', 'NOT MEASURED', 'No `sx` or `theme` props.', 'The harness checks that the root forwards `ref`')
}

// EXPORT-01 from the names each public entry exports in TypeScript.
export function checkExports(component: string, docGen: DocGenOutput | null | undefined, importPath?: string) {
  if (!docGen?.exports) return row('EXPORT-01', 'NOT MEASURED', 'No entry exports from doc-gen.', 'Run doc-gen')
  const expectedEntry = importPath ? importPathEntries[importPath] : undefined
  const found = Object.entries(docGen.exports)
    .filter(([entry, names]) => (!expectedEntry || entry === expectedEntry) && names.includes(component))
    .map(([entry]) => entry)
  if (found.length === 0)
    return row('EXPORT-01', 'GAP', `${component} is not exported from ${expectedEntry ?? 'a public entry'}.`)
  return row('EXPORT-01', 'PASS', `Exported from ${list(found)}.`)
}

export function checkTypes({run, repoRoot}: {run: boolean; repoRoot: string}) {
  if (!run) return row('TYPE-01', 'NOT MEASURED', 'Type check not run.', 'Pass --type-check to run it')
  try {
    execFileSync('npx', ['tsc', '--noEmit', '-p', 'packages/react'], {cwd: repoRoot, stdio: 'pipe'})
    return row('TYPE-01', 'PASS', '`npx tsc --noEmit -p packages/react` exited 0.')
  } catch (error) {
    const stdout = error && typeof error === 'object' && 'stdout' in error ? error.stdout : undefined
    const firstError =
      String(stdout ?? '')
        .split('\n')
        .find(Boolean) ?? 'tsc failed'
    return row('TYPE-01', 'GAP', `tsc failed: ${firstError}`)
  }
}

// CHILD-01 is a judgment call. The script lists the content props a reviewer needs to look at.
export function checkChildren(entries: ReadonlyArray<ComponentEntry>) {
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
function quoted(type: string | undefined) {
  return [...(type ?? '').matchAll(/'([^']+)'|"([^"]+)"/g)].map(match => match.at(1) ?? match[2])
}
// TypeScript can print an alias such as `Size`. Then the docs.json type gives the values.
function literalValues(prop: ComponentProp) {
  const values = quoted(prop.type)
  return values.length ? values : quoted(prop.docsType)
}

function cleanDefault(value: string | undefined) {
  return String(value ?? '').replace(/^['"]|['"]$/g, '')
}

function normalizeType(type: string | undefined) {
  return (type ?? '').replace(/\s+/g, ' ').trim()
}

// Rules from the prop naming guide. Each returns a GAP message.
function guideViolations(where: string, prop: ComponentProp) {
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
function peerDifference(where: string, prop: ComponentProp, peers: ReadonlyArray<ComponentProp>) {
  const mine = normalizeType(prop.type)
  if (!booleanConcepts.includes(prop.name) || !mine || mine === 'boolean' || peers.length === 0) return null
  if (peers.every(peer => normalizeType(peer.type) === 'boolean'))
    return `${where} is \`${mine}\`; other components use \`boolean\``
  return null
}

// NAMES-DEFAULTS first pass. Guide violations are a GAP. Differences from other components are
// listed for a reviewer. The shape of `on*` callbacks belongs to STATE-CALLBACK.
export function checkNamesDefaults(
  component: string,
  entries: ReadonlyArray<ComponentEntry>,
  others: ReadonlyArray<ComponentEntry>,
) {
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

function gitSha(repoRoot: string) {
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

export async function runChecks({component, repoRoot, typeCheck = false, harnessReport, docGen}: RunChecksOptions) {
  const srcRoot = path.join(repoRoot, 'packages/react/src')
  const selected = findComponent(srcRoot, component)
  if (!selected) throw new Error(`No component directory for ${component} under ${path.relative(repoRoot, srcRoot)}`)
  const {dir: componentDir, name} = selected
  docGen ??= await runDocGen(repoRoot)
  const files = walk(componentDir)
  const sourceFiles = files.filter(isSourceFile)
  const testFiles = files.filter(file => isTestFile(file) && /\.[jt]sx?$/.test(file))
  const cssFiles = files.filter(file => file.endsWith('.module.css') && !file.endsWith('.stories.module.css'))
  const docs = readDocs(
    files.filter(file => file.endsWith('.docs.json')),
    name,
  )
  const record = docGenRecord(docGen, name, path.relative(repoRoot, componentDir))
  const harness = readHarness(harnessReport, component)
  const {source: partsSource, parts} = findParts(name, record, docs)
  const entries = componentEntries(name, parts, record, docs)
  const others = usable(docGen)
    .filter(other => other !== record)
    .flatMap(other => Object.entries(other.props).map(([name, props]) => ({name, props})))

  const lint = await runLint(repoRoot, {source: sourceFiles, test: testFiles, css: cssFiles})
  const checks = [
    checkDocs(name, parts, docs, repoRoot, record),
    checkPartNames(name, parts, docGen),
    checkChildren(entries),
    checkAs(name, parts, entries, harness),
    checkRender(entries),
    checkApiProps(entries),
    checkNamesDefaults(name, entries, others),
    typeof typeCheck === 'object' ? typeCheck : checkTypes({run: typeCheck, repoRoot}),
    checkExports(name, docGen, selected.sharedName ? docs?.docs.importPath : undefined),
    checkStructure(srcRoot, componentDir, name),
  ]
  return {
    component,
    sourceSha: gitSha(repoRoot),
    directory: path.relative(repoRoot, componentDir),
    parts,
    partsSource,
    checks: [...applyHarness(checks, name, harness), ...lint],
  }
}

const repoRootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const flag = (name: string) => {
    return args.includes(name) ? args[args.indexOf(name) + 1] : null
  }
  const readJson = <T>(file: string | null | undefined): T | undefined => {
    return file ? JSON.parse(readFileSync(file, 'utf8')) : undefined
  }
  const harnessReport = readJson<HarnessReport>(flag('--harness'))
  const component = args.find(
    (arg, index) =>
      !arg.startsWith('--') && !['--harness', '--doc-gen', '--type-check-result'].includes(args[index - 1]),
  )
  if (!component) {
    process.stderr.write(
      'Usage: node script/component-api-checks.ts <Component|catalog|doc-gen|docs-mismatches|positional-callbacks|type-check> [--type-check | --type-check-result <type-check.json>] [--harness <vitest-report.json>] [--doc-gen <doc-gen.json>]\n',
    )
    process.exit(2)
  }
  if (component === 'catalog') {
    // The skill calculator still names the pre-migration CLI.
    process.stdout.write(
      renderCatalog().replace(
        'node script/component-api-checks.mjs catalog',
        'node script/component-api-checks.ts catalog',
      ),
    )
    process.exit(0)
  }
  // TYPE-01 checks the whole package, so a batch runs it once and passes the row to each component.
  if (component === 'type-check') {
    process.stdout.write(`${JSON.stringify(checkTypes({run: true, repoRoot: repoRootDir}), null, 2)}\n`)
    process.exit(0)
  }
  const docGen = readJson<DocGenOutput>(flag('--doc-gen')) ?? (await runDocGen(repoRootDir))
  const commands: Record<string, (() => unknown) | undefined> = {
    'doc-gen': () => docGen,
    'docs-mismatches': () => docsMismatches(docGen),
    'positional-callbacks': () => positionalCallbacks(docGen),
  }
  const command = commands[component]
  const result = command
    ? command()
    : await runChecks({
        component,
        repoRoot: repoRootDir,
        typeCheck: readJson<CheckRow>(flag('--type-check-result')) ?? args.includes('--type-check'),
        harnessReport,
        docGen,
      })
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}
