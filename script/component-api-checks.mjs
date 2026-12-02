#!/usr/bin/env node
// Deterministic evidence for the component API rubric. See
// .agents/skills/component-api-design/references/rubric.md#check-script
import {execFileSync} from 'node:child_process'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {renderCatalog} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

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

export async function runChecks({component, repoRoot, typeCheck = false}) {
  const srcRoot = path.join(repoRoot, 'packages/react/src')
  const componentDir = findComponentDir(srcRoot, component)
  if (!componentDir)
    throw new Error(`No component directory for ${component} under ${path.relative(repoRoot, srcRoot)}`)
  const files = walk(componentDir)
  const sourceFiles = files.filter(isSourceFile)
  const testFiles = files.filter(file => isTestFile(file) && /\.[jt]sx?$/.test(file))
  const cssFiles = files.filter(file => file.endsWith('.module.css') && !file.endsWith('.stories.module.css'))

  const checks = [
    checkWrapperSafety(sourceFiles, repoRoot),
    checkTypes({run: typeCheck, repoRoot}),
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
  const component = args.find(arg => !arg.startsWith('--'))
  if (!component) {
    process.stderr.write('Usage: node script/component-api-checks.mjs <Component|catalog> [--type-check]\n')
    process.exit(2)
  }
  if (component === 'catalog') {
    process.stdout.write(renderCatalog())
    process.exit(0)
  }
  const result = await runChecks({component, repoRoot: repoRootDir, typeCheck: args.includes('--type-check')})
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}
