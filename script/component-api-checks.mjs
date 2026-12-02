#!/usr/bin/env node
// Deterministic evidence for the component API rubric. See
// .agents/skills/component-api-design/references/rubric.md#check-script
import {execFileSync} from 'node:child_process'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export const partRenames = {
  Blankslate: [{from: 'Heading', to: 'Title'}],
  Card: [{from: 'Heading', to: 'Title'}],
  Dialog: [{from: 'CloseButton', to: 'Close'}],
  TextInput: [{from: 'Action', to: 'TrailingAction'}],
}

const publicEntries = ['index.ts', 'experimental/index.ts', 'next/index.ts', 'deprecated/index.ts']
const couplingPatterns = [
  {label: 'Children traversal', pattern: /\b(?:React\.)?Children\.(?:map|forEach|toArray|count|only)\b/},
  {label: 'cloneElement', pattern: /\b(?:React\.)?cloneElement\(/},
  {label: 'element type check', pattern: /\.type\s*===|\bisValidElement\b|\bisSlot\(/},
  {label: 'slot lookup', pattern: /\buseSlots\(/},
]
const catchAllSnapshot =
  /expect\(\s*(?:container|baseElement|document\.body|asFragment\(\)|render\([^)]*\)(?:\.container)?)\s*\)\s*\.toMatch(?:Inline)?Snapshot/

function isTestFile(file) {
  return /\.(test|spec)\.[jt]sx?$/.test(file) || file.split(path.sep).includes('__tests__')
}

function isSourceFile(file) {
  return (
    /\.[jt]sx?$/.test(file) &&
    !isTestFile(file) &&
    !/\.(stories|figma|docs|types\.test)\.[jt]sx?$/.test(file) &&
    !/\.d\.ts$/.test(file)
  )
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

export function findParts(sourceFiles, component, repoRoot) {
  const declaration = new RegExp(`export const ${component}\\s*=\\s*Object\\.assign\\(\\s*\\w+\\s*,\\s*\\{([^}]*)\\}`)
  for (const file of sourceFiles) {
    const text = readFileSync(file, 'utf8')
    const match = text.match(declaration)
    if (!match) continue
    const parts = match[1]
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .split(',')
      .map(entry => entry.trim())
      .filter(Boolean)
      .map(entry => {
        const [name, value = name] = entry.split(':').map(token => token.trim())
        return {name, value}
      })
      .filter(part => /^[A-Z]/.test(part.name) && !part.name.endsWith('Context'))
      .map(part => {
        const imported = new RegExp(
          `import\\s+(?:\\{[^}]*\\b(?:\\w+\\s+as\\s+)?${part.value}\\b[^}]*\\}|${part.value})\\s+from\\s+'\\.\\./`,
        )
        return {...part, local: !imported.test(text)}
      })
    return {file: path.relative(repoRoot, file), parts}
  }
  return {file: null, parts: []}
}

function row(id, verdict, evidence, reason) {
  return {id, verdict, evidenceClass: 'SOURCE VERIFIED', evidence, ...(reason ? {reason} : {})}
}

export function checkStyle(cssFiles, repoRoot) {
  if (cssFiles.length === 0)
    return row('STYLE-01', 'N/A', 'No component CSS Modules.', 'The component has no CSS Modules')
  const missing = cssFiles.filter(file => !/@layer\s+primer\.components\./.test(readFileSync(file, 'utf8')))
  const names = files => files.map(file => path.relative(repoRoot, file))
  if (missing.length === 0) return row('STYLE-01', 'PASS', `All CSS Modules declare @layer: ${list(names(cssFiles))}.`)
  return row('STYLE-01', 'GAP', `No @layer primer.components.* in ${list(names(missing))}.`)
}

export function checkSelector(component, sourceFiles, parts) {
  const text = sourceFiles.map(file => readFileSync(file, 'utf8')).join('\n')
  const hasIdentity = name =>
    new RegExp(`data-component['"]?\\s*[:=]\\s*\\{?\\s*['"]${name.replace('.', '\\.')}['"]`).test(text)
  const required =
    parts.length === 0 ? [component] : parts.filter(part => part.local).map(part => `${component}.${part.name}`)
  const missing = required.filter(name => !hasIdentity(name))
  const rootNote = parts.length > 0 ? ` Root identity ${hasIdentity(component) ? 'present' : 'absent'}.` : ''
  if (required.length === 0) {
    return row(
      'SELECTOR-01',
      'N/A',
      `All parts are defined by other components.${rootNote}`,
      'No locally defined parts',
    )
  }
  if (missing.length === 0) return row('SELECTOR-01', 'PASS', `data-component found for ${list(required)}.${rootNote}`)
  return row(
    'SELECTOR-01',
    'GAP',
    `No data-component for ${list(missing)}.${rootNote} Searched ${sourceFiles.length} source files.`,
  )
}

export function checkSnapshots(testFiles, repoRoot) {
  if (testFiles.length === 0) return row('SNAPSHOT-01', 'N/A', 'No test files.', 'The component has no tests')
  const catchAll = lineMatches(testFiles, catchAllSnapshot, repoRoot)
  if (catchAll.length > 0) return row('SNAPSHOT-01', 'GAP', `Render-tree snapshots at ${list(catchAll)}.`)
  const focused = lineMatches(testFiles, /toMatch(?:Inline)?Snapshot/, repoRoot)
  return row(
    'SNAPSHOT-01',
    'PASS',
    focused.length === 0 ? 'No snapshot assertions.' : `Snapshots target single elements: ${list(focused)}.`,
  )
}

export function checkWrapperSafety(sourceFiles, repoRoot) {
  const found = couplingPatterns.flatMap(({label, pattern}) =>
    lineMatches(sourceFiles, pattern, repoRoot).map(location => `${label} ${location}`),
  )
  if (found.length === 0)
    return row('WRAPPER-SAFE', 'PASS', 'No Children traversal, cloneElement, type checks, or slot lookups.')
  return row(
    'WRAPPER-SAFE',
    'UNRESOLVED',
    `Parent-child coupling: ${list(found, 8)}.`,
    'A reviewer decides whether each coupling is required and documented',
  )
}

export function checkPartNames(component, parts) {
  if (parts.length === 0) return row('PART-NAMES', 'N/A', 'No public parts.', 'The component has no parts')
  const names = new Set(parts.map(part => part.name))
  const pending = (partRenames[component] ?? []).filter(rename => names.has(rename.from) && !names.has(rename.to))
  if (pending.length > 0) {
    return row(
      'PART-NAMES',
      'GAP',
      `ADR-026 renames not adopted: ${pending.map(r => `${r.from} → ${r.to}`).join(', ')}.`,
    )
  }
  return row('PART-NAMES', 'PASS', `Parts ${list([...names])} have no pending ADR-026 rename.`)
}

export function checkRender(sourceFiles, repoRoot) {
  const found = lineMatches(sourceFiles, /\brender\??\s*:\s*(?:React\.)?(?:ReactElement|\(|RenderProp)/, repoRoot)
  if (found.length === 0) return row('PART-RENDER', 'GAP', 'No rendered part accepts a `render` prop.')
  return row(
    'PART-RENDER',
    'UNRESOLVED',
    `render prop types at ${list(found)}.`,
    'A reviewer confirms element and function forms on every rendered part',
  )
}

export function checkAs(sourceFiles, repoRoot) {
  const found = lineMatches(sourceFiles, /\bas\??\s*:|PolymorphicForwardRefComponent|ForwardRefComponent</, repoRoot)
  return row(
    'PART-AS',
    'UNRESOLVED',
    found.length === 0 ? 'No `as` prop types found.' : `as support at ${list(found)}.`,
    'A reviewer confirms each rendered part keeps behavior and refs with `as`',
  )
}

export function checkDocs(docsFiles, component, parts, repoRoot) {
  if (docsFiles.length === 0) return row('PART-DOCS', 'GAP', 'No docs.json file.')
  const documented = new Set(
    docsFiles.flatMap(file => {
      const docs = JSON.parse(readFileSync(file, 'utf8'))
      return [docs.name, ...(docs.subcomponents ?? []).map(sub => sub.name)]
    }),
  )
  const missing = parts.map(part => `${component}.${part.name}`).filter(name => !documented.has(name))
  const files = list(docsFiles.map(file => path.relative(repoRoot, file)))
  if (missing.length > 0) return row('PART-DOCS', 'GAP', `${files} has no entry for ${list(missing)}.`)
  return row(
    'PART-DOCS',
    'UNRESOLVED',
    `${files} lists ${parts.length === 0 ? 'the root' : `all ${parts.length} parts`}.`,
    'A reviewer checks each entry for the default element, prop and ref target, as/render, and semantics',
  )
}

export function checkExports(srcRoot, component, componentDir, repoRoot) {
  const relativeDir = path.relative(srcRoot, componentDir).split(path.sep).join('/')
  const exported = []
  const internal = []
  for (const entry of publicEntries) {
    const file = path.join(srcRoot, entry)
    if (!existsSync(file)) continue
    for (const [index, line] of readFileSync(file, 'utf8').split('\n').entries()) {
      if (!/^export\b/.test(line)) continue
      const location = `${path.relative(repoRoot, file)}:${index + 1}`
      if (new RegExp(`\\b${component}\\b`).test(line) || line.includes(`'./${path.basename(relativeDir)}'`)) {
        exported.push(location)
      }
      if (line.includes(`${path.basename(relativeDir)}/internal`)) internal.push(location)
    }
  }
  if (exported.length === 0) return row('EXPORT-01', 'GAP', `${component} is not exported from a public entry.`)
  if (internal.length > 0) return row('EXPORT-01', 'GAP', `Internal module exported at ${list(internal)}.`)
  return row('EXPORT-01', 'PASS', `Exported at ${list(exported)}; no internal modules exported.`)
}

export function checkTypes({run, repoRoot}) {
  if (!run) return row('TYPE-01', 'NOT MEASURED', 'Type check not run.', 'Pass --type-check to run it')
  try {
    execFileSync('npx', ['tsc', '--noEmit', '-p', 'packages/react'], {cwd: repoRoot, stdio: 'pipe'})
    return {
      ...row('TYPE-01', 'PASS', '`npx tsc --noEmit -p packages/react` exited 0.'),
      evidenceClass: 'EXECUTION VERIFIED',
    }
  } catch (error) {
    const firstError =
      String(error.stdout ?? '')
        .split('\n')
        .find(Boolean) ?? 'tsc failed'
    return {...row('TYPE-01', 'GAP', `tsc failed: ${firstError}`), evidenceClass: 'EXECUTION VERIFIED'}
  }
}

export function runChecks({component, repoRoot, typeCheck = false}) {
  const srcRoot = path.join(repoRoot, 'packages/react/src')
  const componentDir = findComponentDir(srcRoot, component)
  if (!componentDir)
    throw new Error(`No component directory for ${component} under ${path.relative(repoRoot, srcRoot)}`)
  const files = walk(componentDir)
  const sourceFiles = files.filter(isSourceFile)
  const testFiles = files.filter(file => isTestFile(file) && /\.[jt]sx?$/.test(file))
  const cssFiles = files.filter(file => file.endsWith('.module.css') && !/\.stories\.module\.css$/.test(file))
  const docsFiles = files.filter(file => file.endsWith('.docs.json'))
  const {file: partsFile, parts} = findParts(sourceFiles, component, repoRoot)
  let sourceSha
  try {
    sourceSha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    sourceSha = null
  }

  return {
    component,
    sourceSha,
    directory: path.relative(repoRoot, componentDir),
    parts: parts.map(part => ({name: part.name, local: part.local})),
    partsFile,
    checks: [
      checkDocs(docsFiles, component, parts, repoRoot),
      checkWrapperSafety(sourceFiles, repoRoot),
      checkPartNames(component, parts),
      checkAs(sourceFiles, repoRoot),
      checkRender(sourceFiles, repoRoot),
      checkTypes({run: typeCheck, repoRoot}),
      checkExports(srcRoot, component, componentDir, repoRoot),
      checkStyle(cssFiles, repoRoot),
      checkSelector(component, sourceFiles, parts),
      checkSnapshots(testFiles, repoRoot),
    ],
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const component = args.find(arg => !arg.startsWith('--'))
  if (!component) {
    process.stderr.write('Usage: node script/component-api-checks.mjs <Component> [--type-check]\n')
    process.exit(2)
  }
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const result = runChecks({component, repoRoot, typeCheck: args.includes('--type-check')})
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}
