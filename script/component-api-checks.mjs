#!/usr/bin/env node
// Deterministic evidence for the component API rubric. See
// .agents/skills/component-api-design/references/rubric.md#check-script
import {execFileSync} from 'node:child_process'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {renderCatalog} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

// Parts and props for every docs.json from @primer/doc-gen. parseTypeInfo comes from the doc-gen
// source, which Node loads with type stripping. createComparisonSummary comes from the built package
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
  const {getTSProgram, parseTypeInfo} = await import('../packages/doc-gen/src/ts-utils.ts')
  const {createComparisonSummary} = await import('@primer/doc-gen')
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
        const compare = (entry, docsProps, tsInfo) =>
          differences(
            entry,
            createComparisonSummary(docsProps ?? [], tsInfo),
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
  return {docGen: 'packages/doc-gen/src/ts-utils.ts', exports: entryExports(program, repoRoot), components}
}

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

export function findComponentDir(srcRoot, component) {
  for (const candidate of [component, path.join('experimental', component), path.join('next', component)]) {
    const dir = path.join(srcRoot, candidate)
    if (existsSync(dir) && statSync(dir).isDirectory()) return dir
  }
  return null
}

function lineMatches(files, pattern, repoRoot) {
  const matches = []
  for (const file of files) {
    for (const [index, line] of readFileSync(file, 'utf8').split('\n').entries()) {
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

export async function runChecks({component, repoRoot, typeCheck = false, docGen}) {
  const srcRoot = path.join(repoRoot, 'packages/react/src')
  const componentDir = findComponentDir(srcRoot, component)
  if (!componentDir)
    throw new Error(`No component directory for ${component} under ${path.relative(repoRoot, srcRoot)}`)
  docGen ??= await runDocGen(repoRoot)
  const files = walk(componentDir)
  const sourceFiles = files.filter(isSourceFile)
  const testFiles = files.filter(file => isTestFile(file) && /\.[jt]sx?$/.test(file))
  const cssFiles = files.filter(file => file.endsWith('.module.css') && !file.endsWith('.stories.module.css'))

  const checks = [
    checkWrapperSafety(sourceFiles, repoRoot),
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
    checks: [...checks],
  }
}

const repoRootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const flag = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
  const readJson = file => (file ? JSON.parse(readFileSync(file, 'utf8')) : undefined)
  const component = args.find((arg, index) => !arg.startsWith('--') && !['--doc-gen'].includes(args[index - 1]))
  if (!component) {
    process.stderr.write(
      'Usage: node script/component-api-checks.mjs <Component|catalog|doc-gen> [--type-check] [--doc-gen <doc-gen.json>]\n',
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
  }
  const result = commands[component]
    ? commands[component]()
    : await runChecks({component, repoRoot: repoRootDir, typeCheck: args.includes('--type-check'), docGen})
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}
