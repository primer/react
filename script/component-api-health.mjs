// Nightly component API health run. Run artifacts are the record: one `component-api-grade-<slug>`
// artifact per graded component. Each run reads the latest artifacts from earlier runs, grades only
// components whose inputs changed, and writes a job summary plus a dry-run preview of the issues.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {assert, rubricVersion} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {renderComponentBody, scoreText, summarizeAudit} from './component-api-report.mjs'

export const workflowFile = 'component-api-health.lock.yml'
export const maxBatchSize = 5
const metaSchema = 2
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

function findingKey(item) {
  return [...item.checkIds].sort().join('+')
}

function metaFindings(items) {
  return items.map(item => ({
    key: findingKey(item),
    checkIds: item.checkIds,
    severity: item.finding?.severity ?? null,
    title: item.finding?.title ?? null,
  }))
}

export function buildMeta({report, fingerprint, run}) {
  const summary = summarizeAudit(report.audit)
  return {
    schema: metaSchema,
    component: report.audit.component,
    slug: report.slug,
    fingerprint: fingerprint.fingerprint,
    source: fingerprint.source,
    inputs: fingerprint.inputs,
    sourceSha: report.audit.sourceSha,
    rubricVersion,
    gradedAt: run.startedAt,
    runId: run.id,
    runUrl: run.url,
    score: scoreText(report.grade),
    status: report.grade.status,
    toFix: metaFindings(summary.toFix),
    optional: metaFindings(summary.optional),
    needsEvidence: summary.needsEvidence.map(item => item.checkId),
  }
}

// What changed between two graded results of one component.
export function compareResults(previous, current) {
  if (!previous) return {kind: 'new', added: current.toFix, resolved: []}
  const before = new Map(previous.toFix.map(item => [item.key, item]))
  const after = new Map(current.toFix.map(item => [item.key, item]))
  return {
    kind: 'regraded',
    scoreBefore: previous.score,
    scoreAfter: current.score,
    statusBefore: previous.status,
    statusAfter: current.status,
    added: current.toFix.filter(item => !before.has(item.key)),
    resolved: previous.toFix.filter(item => !after.has(item.key)),
  }
}

// Reads earlier runs of this workflow on the default branch, newest first, and returns the latest
// unexpired grade artifact for each wanted name.
export async function findPreviousArtifacts({api, names, branch, maxRuns = 100}) {
  const wanted = new Set(names)
  const found = new Map()
  for (let page = 1; page <= Math.ceil(maxRuns / 50) && found.size < wanted.size; page += 1) {
    const {workflow_runs: runs} = await api.get(
      `/actions/workflows/${workflowFile}/runs?branch=${encodeURIComponent(branch)}&status=completed&per_page=50&page=${page}`,
    )
    for (const run of runs) {
      if (!['schedule', 'workflow_dispatch'].includes(run.event)) continue
      const {artifacts} = await api.get(`/actions/runs/${run.id}/artifacts?per_page=100`)
      for (const artifact of artifacts) {
        if (artifact.expired || !wanted.has(artifact.name) || found.has(artifact.name)) continue
        found.set(artifact.name, {
          id: artifact.id,
          name: artifact.name,
          runId: run.id,
          runUrl: run.html_url,
          artifactUrl: `${run.html_url}/artifacts/${artifact.id}`,
        })
      }
      if (found.size === wanted.size) break
    }
    if (runs.length < 50) break
  }
  return found
}

// Files in one component's artifact. report.md is the readable result in the issue format.
export function bundleFiles({report, meta, run}) {
  const {body} = renderComponentBody({report, run, repoUrl: run.repoUrl})
  const files = {
    'meta.json': `${JSON.stringify(meta, null, 2)}\n`,
    'report.md': `# ${report.audit.component} API health\n\n${body}\n`,
    'audit.json': `${JSON.stringify(report.auditPayload ?? report.audit, null, 2)}\n`,
    'calculation.json': `${JSON.stringify(report.grade, null, 2)}\n`,
  }
  if (report.checkOutput) files['checks.json'] = `${JSON.stringify(report.checkOutput, null, 2)}\n`
  return files
}
