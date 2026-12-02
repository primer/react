// Nightly component API health run. Run artifacts are the record: one `component-api-grade-<slug>`
// artifact per graded component. Each run reads the latest artifacts from earlier runs, grades only
// components whose inputs changed, and writes a job summary plus a dry-run preview of the issues.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {assert} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

export const maxBatchSize = 5
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Files that change how every component is graded. A change to any of them regrades everything.
export const gradingInputs = [
  '.agents/skills/component-api-design',
  '.agents/skills/modular-ds-spectrum-model',
  '.agents/skills/modular-ds-accessibility-contract',
  '.github/agents/component-api-grader.agent.md',
  'contributor-docs/adrs/adr-026-parts-based-composition.md',
  'script/component-api-checks.mjs',
]

function git(args, cwd = repoRoot) {
  return execFileSync('git', args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim()
}

function gitObject(revisionPath, cwd) {
  try {
    return git(['rev-parse', `HEAD:${revisionPath}`], cwd)
  } catch {
    return null
  }
}

// Components with a docs.json entry that is not deprecated and a directory the check script can find.
export async function listComponents(root = repoRoot) {
  const {findComponentDir} = await import(pathToFileURL(path.join(root, 'script/component-api-checks.mjs')).href)
  const srcRoot = path.join(root, 'packages/react/src')
  const statuses = new Map()
  for (const directory of readdirSync(srcRoot)) {
    const full = path.join(srcRoot, directory)
    if (!statSync(full).isDirectory()) continue
    for (const file of readdirSync(full).filter(name => name.endsWith('.docs.json'))) {
      const {name, status} = JSON.parse(readFileSync(path.join(full, file), 'utf8'))
      if (typeof name !== 'string') continue
      if (status !== 'deprecated' || !statuses.has(name)) statuses.set(name, status)
    }
  }
  const components = []
  for (const [name, status] of statuses) {
    if (status === 'deprecated') continue
    const directory = findComponentDir(srcRoot, name)
    if (directory) components.push({name, directory: path.relative(root, directory)})
  }
  return components.sort((a, b) => a.name.localeCompare(b.name))
}

// What a grade depends on: the component's directory and the shared grading inputs, as Git object IDs.
export function fingerprintComponent(component, root = repoRoot) {
  const inputs = Object.fromEntries(gradingInputs.map(input => [input, gitObject(input, root)]))
  const source = gitObject(component.directory, root)
  const fingerprint = createHash('sha256').update(JSON.stringify({source, inputs})).digest('hex')
  return {fingerprint, source, inputs}
}

function changeReason(current, previous) {
  if (!previous) return 'not graded yet'
  if (previous.source !== current.source) return 'source changed'
  return 'rubric or grader changed'
}

// Decides which components to grade this run. Changed components go first, then never-graded ones,
// each oldest first, so a full sweep rotates through every component over several nights.
export function planRun(components, {force = false, batchSize = maxBatchSize} = {}) {
  assert(
    Number.isInteger(batchSize) && batchSize >= 1 && batchSize <= maxBatchSize,
    `Batch size must be 1-${maxBatchSize}`,
  )
  const rank = {'source changed': 0, 'rubric or grader changed': 1, 'not graded yet': 2, forced: 3}
  const entries = components.map(component => {
    const previous = component.previous?.meta ?? null
    const unchanged = previous?.fingerprint === component.fingerprint
    if (unchanged && !force) return {...component, decision: 'unchanged', reason: null}
    return {...component, decision: 'grade', reason: unchanged ? 'forced' : changeReason(component, previous)}
  })
  const due = entries
    .filter(entry => entry.decision === 'grade')
    .sort(
      (a, b) =>
        rank[a.reason] - rank[b.reason] ||
        String(a.previous?.meta?.gradedAt ?? '').localeCompare(String(b.previous?.meta?.gradedAt ?? '')) ||
        a.name.localeCompare(b.name),
    )
  const batch = new Set(due.slice(0, batchSize).map(entry => entry.name))
  for (const entry of entries) {
    if (entry.decision === 'grade' && !batch.has(entry.name)) entry.decision = 'queued'
  }
  return {entries, batch: due.slice(0, batchSize).map(entry => entry.name)}
}
