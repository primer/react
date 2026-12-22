// Nightly component API health run. Run artifacts are the record: one `component-api-grade-<slug>`
// artifact per graded component. Each run reads the latest artifacts from earlier runs, grades only
// components whose inputs changed, and writes a job summary.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import {appendFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {assert, rubricVersion} from './component-api/scorecard.ts'
import {
  checkSourceSha,
  componentSlug,
  applyDeterministic,
  loadReport,
  renderComponentBody,
  renderSummary,
  scoreText,
  summarizeAudit,
  verifyCitations,
} from './component-api-report.ts'
import type {
  Decision,
  FindingItem,
  GradeChange,
  GradeSummary,
  Naming,
  Report,
  ResultFinding,
  SummaryResult,
} from './component-api-report.ts'
import type {CheckRow, DocGenOutput, HarnessReport} from './component-api-checks.ts'

type RunChecks = Awaited<ReturnType<typeof loadChecks>>['runChecks']
type CheckOutput = Awaited<ReturnType<RunChecks>>

interface Component {
  name: string
  directory: string
}

interface Fingerprint {
  fingerprint: string
  source: string | null
  inputs: Record<string, string | null>
}

interface PreviousMeta extends GradeSummary {
  fingerprint: string
  source: string | null
  gradedAt: string
  inputs?: Fingerprint['inputs']
  positionalCallbacks?: number
}

interface Meta extends Omit<PreviousMeta, 'inputs'>, Fingerprint {
  schema: number
  component: string
  slug: string
  rubricVersion: string
  runId: string | null
  runUrl: string | null
  optional: Array<ResultFinding>
}

interface PreviousGrade {
  meta: PreviousMeta
  directory: string
  artifactUrl: string
  runUrl?: string
}

interface PlanEntry extends Component, Fingerprint {
  slug: string
  previous?: PreviousGrade
  decision: Decision
  reason: string | null
}

interface Run {
  repoUrl: string
  id: string | null
  url: string | null
  sha: string
  startedAt: string
  pr?: number
  sourceSha?: string
}

interface Plan {
  run: Run
  entries: Array<PlanEntry>
  batch: Array<string>
  errors: Array<string>
}

interface State {
  results: Array<SummaryResult>
  errors: Array<string>
  naming: Naming | null
}

interface CheckVerdict {
  id: string
  verdict: string
}

interface AuditChecks {
  checks?: ReadonlyArray<CheckVerdict>
}

interface PreviousAudit extends AuditChecks {
  audits?: ReadonlyArray<AuditChecks>
}

interface Artifact {
  id: number
  name: string
  runId: number
  runUrl: string
  artifactUrl: string
}

interface ApiReader {
  get(endpoint: string): Promise<unknown>
}

interface WorkflowRunsResponse {
  workflow_runs: Array<{id: number; event: string; html_url: string}>
}

interface ArtifactsResponse {
  artifacts: Array<{id: number; name: string; expired: boolean}>
}

interface PullRequestResponse {
  number: number
  head: {sha: string; repo: {full_name: string} | null}
}

interface PullRequestFile {
  filename: string
  previous_filename?: string
}

interface PlanOptions {
  out: string
  pr?: string
  components?: string
  force?: boolean
  'batch-size'?: string
}

interface OutputOptions {
  plan: string
  out: string
}

export const artifactPrefix = 'component-api-grade-'
const harnessFile = 'packages/react/src/__tests__/component-api-merge.test.tsx'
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
  '.github/workflows/component-api-health.md',
  'packages/doc-gen/src',
  harnessFile,
  'script/component-api-checks.ts',
  'script/component-api',
  'script/eslint-rules',
  'package.json',
  'eslint.config.mjs',
  'stylelint.config.mjs',
  'script/component-api-report.ts',
]

function git(args: ReadonlyArray<string>, cwd = repoRoot) {
  return execFileSync('git', args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim()
}

function gitObject(revisionPath: string, cwd: string, revision = 'HEAD') {
  try {
    return git(['rev-parse', `${revision}:${revisionPath}`], cwd)
  } catch {
    return null
  }
}

async function loadChecks() {
  return import('./component-api-checks.ts')
}

// Components with a current docs.json entry under `root`, found with this checkout's grader.
export async function listComponents(root = repoRoot): Promise<Array<Component>> {
  const {documentedComponents} = await loadChecks()
  const srcRoot = path.join(root, 'packages/react/src')
  return [...documentedComponents(srcRoot)]
    .filter(([, {status}]) => status !== 'deprecated')
    .map(([name, {dir}]) => ({name, directory: path.relative(root, dir)}))
    .sort((a, b) => a.name.localeCompare(b.name))
}

// Tests, fixtures and action pins in a shared input can't change a grade.
const ignoredInputFile = (file: string) => /(^|\/)(__tests__|__fixtures__|fixtures)\/|\.test\.[cm]?[jt]sx?$/.test(file)
// `uses: actions/setup-node@<sha> # v7` keeps `uses: actions/setup-node`.
const actionPin = /^(\s*(?:-\s+)?uses:\s*[^@\s]+)@.*$/

function hashText(text: string) {
  return createHash('sha1').update(text).digest('hex')
}

// A shared grading input as one ID: the Git object ID of a file, or a hash of a directory's files
// without tests. The workflow's ID leaves out the refs its actions are pinned to.
export function gradingInputId(input: string, root = repoRoot, revision = 'HEAD') {
  const id = gitObject(input, root, revision)
  if (!id) return null
  if (input.endsWith('.md') && input.startsWith('.github/workflows/')) {
    const text = git(['cat-file', 'blob', id], root)
    return hashText(
      text
        .split('\n')
        .map(line => line.replace(actionPin, '$1'))
        .join('\n'),
    )
  }
  if (git(['cat-file', '-t', id], root) !== 'tree') return id
  const files = git(['ls-tree', '-r', revision, '--', input], root)
    .split('\n')
    .filter(line => line && !ignoredInputFile(line.slice(line.indexOf('\t') + 1)))
  return hashText(files.join('\n'))
}

const inputIds = new Map<string, Fingerprint['inputs']>()
function gradingInputIds(root: string) {
  let ids = inputIds.get(root)
  if (!ids) {
    ids = Object.fromEntries(gradingInputs.map(input => [input, gradingInputId(input, root)]))
    inputIds.set(root, ids)
  }
  return ids
}

// What a grade depends on: the component's directory and the shared grading inputs.
export function fingerprintComponent(
  component: Pick<Component, 'directory'>,
  root = repoRoot,
  sourceRevision = 'HEAD',
): Fingerprint {
  const inputs = gradingInputIds(root)
  const source = gitObject(component.directory, root, sourceRevision)
  const fingerprint = createHash('sha256').update(JSON.stringify({source, inputs})).digest('hex')
  return {fingerprint, source, inputs}
}

function changeReason(current: Pick<Fingerprint, 'source'>, previous: Pick<Fingerprint, 'source'> | null) {
  if (!previous) return 'not graded yet'
  if (previous.source !== current.source) return 'source changed'
  return 'rubric or grader changed'
}

// Never-graded components get up to `newSlots` of each batch. The rest go oldest grade first.
type PlanComponent = Pick<PlanEntry, 'name' | 'fingerprint' | 'source'> & {
  previous?: {meta: Pick<PreviousMeta, 'fingerprint' | 'source' | 'gradedAt'>}
}

export function planRun<ComponentInput extends PlanComponent>(
  components: ReadonlyArray<ComponentInput>,
  {force = false, batchSize = maxBatchSize, newSlots = 2} = {},
) {
  assert(
    Number.isInteger(batchSize) && batchSize >= 1 && batchSize <= maxBatchSize,
    `Batch size must be 1-${maxBatchSize}`,
  )
  const entries = components.map<ComponentInput & {decision: Decision; reason: string | null}>(component => {
    const previous = component.previous?.meta ?? null
    const unchanged = previous?.fingerprint === component.fingerprint
    if (unchanged && !force) return {...component, decision: 'unchanged', reason: null}
    return {...component, decision: 'grade', reason: unchanged ? 'forced' : changeReason(component, previous)}
  })
  const gradedAt = (entry: PlanComponent) => {
    return String(entry.previous?.meta.gradedAt ?? '')
  }
  const due = entries.filter(entry => entry.decision === 'grade')
  const fresh = due.filter(entry => !entry.previous).sort((a, b) => a.name.localeCompare(b.name))
  const stale = due
    .filter(entry => entry.previous)
    .sort((a, b) => gradedAt(a).localeCompare(gradedAt(b)) || a.name.localeCompare(b.name))
  const reserved = fresh.slice(0, newSlots)
  const batch = [...reserved, ...stale, ...fresh.slice(reserved.length)].slice(0, batchSize).map(entry => entry.name)
  for (const entry of entries) {
    if (entry.decision === 'grade' && !batch.includes(entry.name)) entry.decision = 'queued'
  }
  return {entries, batch}
}

// PR grades use their own prefix, so they never become main's previous grades.
export function gradeArtifactName(slug: string, pr?: number) {
  return `${pr ? 'component-api-pr-grade-' : artifactPrefix}${slug}`
}

export function touchedComponents(components: ReadonlyArray<Component>, files: ReadonlyArray<string>) {
  return components
    .filter(component => files.some(file => file.startsWith(`${component.directory}/`)))
    .map(component => component.name)
}

export function changedChecks(previousAudit: PreviousAudit | null, audit: {checks: ReadonlyArray<CheckVerdict>}) {
  const before = new Map(
    ((previousAudit?.audits?.[0] ?? previousAudit)?.checks ?? []).map(row => [row.id, row.verdict]),
  )
  return audit.checks
    .filter(row => before.has(row.id) && before.get(row.id) !== row.verdict)
    .map(row => `${row.id} ${before.get(row.id)} → ${row.verdict}`)
}

function findingKey(item: FindingItem) {
  return [...item.checkIds].sort().join('+')
}

function metaFindings(items: ReadonlyArray<FindingItem>): Array<ResultFinding> {
  return items.map(item => ({
    key: findingKey(item),
    checkIds: item.checkIds,
    severity: item.finding.severity,
    title: item.finding.title,
  }))
}

export function buildMeta({report, fingerprint, run}: {report: Report; fingerprint: Fingerprint; run: Run}): Meta {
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

// What changed between two graded results of one component. A finding whose checks now need
// evidence is not counted as resolved.
export function compareResults(previous: GradeSummary | null, current: GradeSummary): GradeChange {
  if (!previous) return {kind: 'new', added: current.toFix, resolved: []}
  const before = new Map(previous.toFix.map(item => [item.key, item]))
  const after = new Map(current.toFix.map(item => [item.key, item]))
  const unproven = new Set(current.needsEvidence ?? [])
  return {
    kind: 'regraded',
    scoreBefore: previous.score,
    scoreAfter: current.score,
    statusBefore: previous.status,
    statusAfter: current.status,
    added: current.toFix.filter(item => !before.has(item.key)),
    resolved: previous.toFix.filter(item => !after.has(item.key) && !item.checkIds.some(id => unproven.has(id))),
  }
}

// Reads earlier runs of this workflow on the default branch, newest first, and returns the latest
// unexpired grade artifact for each wanted name.
export async function findPreviousArtifacts({
  api,
  names,
  branch,
  maxRuns = 100,
}: {
  api: ApiReader
  names: ReadonlyArray<string>
  branch: string
  maxRuns?: number
}) {
  const wanted = new Set(names)
  const found = new Map<string, Artifact>()
  for (let page = 1; page <= Math.ceil(maxRuns / 50) && found.size < wanted.size; page += 1) {
    const {workflow_runs: runs} = (await api.get(
      `/actions/workflows/${workflowFile}/runs?branch=${encodeURIComponent(branch)}&status=completed&per_page=50&page=${page}`,
    )) as WorkflowRunsResponse
    for (const run of runs) {
      if (!['schedule', 'workflow_dispatch'].includes(run.event)) continue
      const {artifacts} = (await api.get(`/actions/runs/${run.id}/artifacts?per_page=100`)) as ArtifactsResponse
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

function createApi({
  apiUrl,
  repository,
  token,
  fetchImpl = fetch,
}: {
  apiUrl: string
  repository: string
  token: string
  fetchImpl?: typeof fetch
}) {
  const root = `${apiUrl.replace(/\/$/, '')}/repos/${repository}`
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }
  return {
    async get(endpoint: string): Promise<unknown> {
      const response = await fetchImpl(`${root}${endpoint}`, {headers})
      assert(response.ok, `GET ${endpoint} failed (${response.status})`)
      return response.json()
    },
    async download(endpoint: string, file: string) {
      const response = await fetchImpl(`${root}${endpoint}`, {headers, redirect: 'follow'})
      assert(response.ok, `GET ${endpoint} failed (${response.status})`)
      await writeFile(file, Buffer.from(await response.arrayBuffer()))
    },
  }
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, 'utf8'))
}

async function downloadPrevious({
  api,
  artifact,
  directory,
}: {
  api: ReturnType<typeof createApi>
  artifact: Artifact
  directory: string
}) {
  await mkdir(directory, {recursive: true})
  const zip = path.join(directory, '..', `${artifact.name}.zip`)
  await api.download(`/actions/artifacts/${artifact.id}/zip`, zip)
  execFileSync('unzip', ['-o', '-q', zip, '-d', directory])
  await rm(zip, {force: true})
  const meta = (await readJson(path.join(directory, 'meta.json'))) as Meta
  assert(meta.schema === metaSchema, `${artifact.name}: unsupported meta schema`)
  return meta
}

function writeOutput(name: string, value: string) {
  if (!process.env.GITHUB_OUTPUT) return
  return appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`)
}

// Same-repository PRs only: the agent job runs the PR's component code.
async function readPullRequest(api: ApiReader, number: string, repository: string) {
  assert(/^\d+$/.test(number), `Invalid PR number: ${number}`)
  const pr = (await api.get(`/pulls/${number}`)) as PullRequestResponse
  assert(pr.head.repo?.full_name === repository, `PR #${number} is from a fork`)
  const files: Array<string> = []
  for (let page = 1; page <= 30; page += 1) {
    const changed = (await api.get(`/pulls/${number}/files?per_page=100&page=${page}`)) as Array<PullRequestFile>
    files.push(
      ...changed.flatMap(file => {
        return [file.filename, file.previous_filename].filter((name): name is string => {
          return Boolean(name)
        })
      }),
    )
    if (changed.length < 100) break
  }
  return {number: pr.number, sha: pr.head.sha, files}
}

async function listComponentsAt(sha: string) {
  git(['fetch', '--no-tags', '--depth=1', 'origin', sha])
  const directory = await mkdtemp(path.join(os.tmpdir(), 'component-api-source-'))
  git(['worktree', 'add', '--detach', directory, sha])
  try {
    return await listComponents(directory)
  } finally {
    git(['worktree', 'remove', '--force', directory])
  }
}

function runContext(env: NodeJS.ProcessEnv): Run & {repository: string} {
  const serverUrl = env.GITHUB_SERVER_URL || 'https://github.com'
  const repository = env.GITHUB_REPOSITORY || 'primer/react'
  const repoUrl = `${serverUrl}/${repository}`
  return {
    repository,
    repoUrl,
    id: env.GITHUB_RUN_ID ?? null,
    url: env.GITHUB_RUN_ID ? `${repoUrl}/actions/runs/${env.GITHUB_RUN_ID}` : null,
    sha: env.GITHUB_SHA || git(['rev-parse', 'HEAD']),
    startedAt: new Date().toISOString(),
  }
}

function parseComponentList(value?: string) {
  if (!value) return null
  const names = value
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)
  for (const name of names) componentSlug(name)
  return names
}

async function commandPlan(values: PlanOptions, env: NodeJS.ProcessEnv) {
  const out = path.resolve(values.out)
  await mkdir(out, {recursive: true})
  const run = runContext(env)
  const api = env.GITHUB_TOKEN
    ? createApi({
        apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
        repository: run.repository,
        token: env.GITHUB_TOKEN,
      })
    : null
  let pr = null
  if (values.pr) {
    assert(api, 'GITHUB_TOKEN is required with --pr')
    pr = await readPullRequest(api, values.pr, run.repository)
  }
  if (pr) Object.assign(run, {pr: pr.number, sourceSha: pr.sha})
  const all = pr ? await listComponentsAt(pr.sha) : await listComponents()
  const requested = parseComponentList(values.components) ?? (pr ? touchedComponents(all, pr.files) : null)
  if (requested) {
    const known = new Set(all.map(component => component.name))
    for (const name of requested) assert(known.has(name), `Unknown component: ${name}`)
  }
  const components = all
    .filter(component => !requested || requested.includes(component.name))
    .map<Omit<PlanEntry, 'decision' | 'reason'>>(component => ({
      ...component,
      slug: componentSlug(component.name),
      ...fingerprintComponent(component, repoRoot, run.sourceSha ?? 'HEAD'),
    }))

  const errors = []
  if (api && env.DEFAULT_BRANCH) {
    const artifacts = await findPreviousArtifacts({
      api,
      names: components.map(component => `${artifactPrefix}${component.slug}`),
      branch: env.DEFAULT_BRANCH,
    })
    for (const component of components) {
      const artifact = artifacts.get(`${artifactPrefix}${component.slug}`)
      if (!artifact) continue
      const directory = path.join('previous', component.slug)
      try {
        const meta = await downloadPrevious({api, artifact, directory: path.join(out, directory)})
        component.previous = {meta, directory, artifactUrl: artifact.artifactUrl, runUrl: artifact.runUrl}
      } catch (error) {
        errors.push(`${component.name}: could not read the last artifact: ${errorMessage(error)}`)
      }
    }
  } else {
    errors.push('No GITHUB_TOKEN or DEFAULT_BRANCH, so earlier results were not read')
  }

  const {entries, batch} = planRun(components, {
    force: values.force || Boolean(pr),
    batchSize: Number(values['batch-size'] ?? maxBatchSize),
  })
  const plan: Plan = {run, entries, batch, errors}
  await writeFile(path.join(out, 'plan.json'), `${JSON.stringify(plan, null, 2)}\n`)
  await writeOutput('grade_count', String(batch.length))

  if (batch.length === 0) {
    const summary = renderSummary({entries, results: [], run, errors})
    if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
    process.stdout.write(`${summary}\n`)
  } else {
    const names = batch.join(', ')
    if (env.GITHUB_STEP_SUMMARY) {
      await appendFile(
        env.GITHUB_STEP_SUMMARY,
        `Grading ${batch.length} component(s): ${names}. Results are in the record job summary.\n`,
      )
    }
    process.stdout.write(`Grading ${names}\n`)
  }
  for (const error of errors) process.stdout.write(`::warning::${error}\n`)
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

async function loadGradedReport({
  name,
  input,
  run,
  runChecks,
  harnessReport,
  docGen,
}: {
  name: string
  input: string
  run: Run
  runChecks: RunChecks
  harnessReport?: HarnessReport
  docGen: DocGenOutput
}) {
  const base = name.replace(/\s+/g, '-')
  const auditPath = path.join(input, `${base}.audit.json`)
  const skippedPath = path.join(input, `${base}.skipped.md`)
  if (!existsSync(auditPath) && existsSync(skippedPath)) {
    throw new Error((await readFile(skippedPath, 'utf8')).trim().slice(0, 300))
  }
  assert(existsSync(auditPath), 'no audit file was written')
  const report = loadReport(await readFile(auditPath, 'utf8'))
  assert(report.audit.component === name, `audit is for ${report.audit.component}`)
  checkSourceSha(report, run.sourceSha ?? run.sha)
  await verifyCitations(report, repoRoot)
  const checkOutput = await runChecks({component: name, repoRoot, harnessReport, docGen})
  // This job has no dependencies installed, so TYPE-01 comes from the agent job's check step.
  const agentChecksPath = path.join(input, `${base}.checks.json`)
  if (existsSync(agentChecksPath)) {
    const agentChecks = (await readJson(agentChecksPath)) as {checks?: Array<CheckRow>}
    const typeRow = agentChecks.checks?.find(row => row.id === 'TYPE-01')
    if (typeRow) {
      checkOutput.checks = checkOutput.checks.map(row => (row.id === 'TYPE-01' ? typeRow : row))
    }
  }
  return {...applyDeterministic(report, checkOutput), checkOutput}
}

// Files in one component's artifact. report.md is the scorecard.
export function bundleFiles({report, meta, run}: {report: Report & {checkOutput?: CheckOutput}; meta: Meta; run: Run}) {
  const {body} = renderComponentBody({report, run, repoUrl: run.repoUrl})
  const files: Record<string, string> = {
    'meta.json': `${JSON.stringify(meta, null, 2)}\n`,
    'report.md': `# ${report.audit.component} API health\n\n${body}\n`,
    'audit.json': `${JSON.stringify(report.auditPayload ?? report.audit, null, 2)}\n`,
    'calculation.json': `${JSON.stringify(report.grade, null, 2)}\n`,
  }
  if (report.checkOutput) files['checks.json'] = `${JSON.stringify(report.checkOutput, null, 2)}\n`
  return files
}

// A repository-wide count from the most recent earlier artifact that recorded it.
export function lastCount(entries: ReadonlyArray<Pick<PlanEntry, 'previous'>>, key: 'positionalCallbacks') {
  const metas = entries
    .map(entry => entry.previous?.meta)
    .filter((meta): meta is PreviousMeta => {
      return meta != null && typeof meta[key] === 'number'
    })
    .sort((a, b) => String(b.gradedAt).localeCompare(String(a.gradedAt)))
  return metas[0]?.[key] ?? null
}

async function commandRecord(values: OutputOptions & {input: string}, env: NodeJS.ProcessEnv) {
  const out = path.resolve(values.out)
  const plan = (await readJson(path.join(values.plan, 'plan.json'))) as Plan
  const run = {...plan.run, ...runContext(env), startedAt: plan.run.startedAt, sha: plan.run.sha}
  const {runChecks, namingSummary, docsMismatches, positionalCallbacks} = await loadChecks()
  const errors = [...plan.errors]
  // The agent job writes the merge harness results as a Vitest JSON report.
  const harnessPath = path.join(values.input, 'harness.json')
  const harnessReport = existsSync(harnessPath) ? ((await readJson(harnessPath)) as HarnessReport) : undefined
  if (!harnessReport) errors.push('No harness report, so harness-backed checks were not cross-checked')
  // The agent job writes doc-gen's parts and props. This job has no TypeScript to compute them.
  const docGenPath = path.join(values.input, 'docgen.json')
  const docGen = existsSync(docGenPath) ? ((await readJson(docGenPath)) as DocGenOutput) : {components: []}
  if (!existsSync(docGenPath)) errors.push('No doc-gen output, so parts and props came from docs.json only')
  const mismatches = docsMismatches(docGen)
  const callbacks = positionalCallbacks(docGen)
  const naming = docGen.components.length
    ? {
        ...namingSummary(docGen),
        docsMismatches: mismatches.count,
        propDifferences: mismatches.propDifferences,
        positionalCallbacks: callbacks.length,
        positionalCallbacksBefore: lastCount(plan.entries, 'positionalCallbacks'),
      }
    : null
  await mkdir(out, {recursive: true})
  const artifacts = {
    'docgen.json': docGen,
    'docs-mismatches.json': mismatches,
    'positional-callbacks.json': callbacks,
  }
  for (const [file, data] of Object.entries(artifacts))
    await writeFile(path.join(out, file), `${JSON.stringify(data, null, 2)}\n`)
  const results: Array<SummaryResult> = []
  let slot = 0
  for (const name of plan.batch) {
    const entry = plan.entries.find(item => item.name === name)
    try {
      assert(entry, `No plan entry for ${name}`)
      const report = await loadGradedReport({name, input: values.input, run, runChecks, harnessReport, docGen})
      const meta = {...buildMeta({report, fingerprint: entry, run}), positionalCallbacks: naming?.positionalCallbacks}
      const change = compareResults(entry.previous?.meta ?? null, meta)
      const previousAudit = path.join(values.plan, entry.previous?.directory ?? '', 'audit.json')
      if (entry.previous && existsSync(previousAudit)) {
        change.checks = changedChecks((await readJson(previousAudit)) as PreviousAudit, report.audit)
      }
      const addedKeys = new Set(change.added.map(item => item.key))
      const addedItems = summarizeAudit(report.audit).toFix.filter(item => addedKeys.has(findingKey(item)))
      slot += 1
      const directory = path.join(out, 'bundles', entry.slug)
      await mkdir(directory, {recursive: true})
      for (const [file, content] of Object.entries(bundleFiles({report, meta, run}))) {
        await writeFile(path.join(directory, file), content)
      }
      if (env.GITHUB_ENV) {
        await appendFile(
          env.GITHUB_ENV,
          `GRADE_SLOT_${slot}_NAME=${gradeArtifactName(entry.slug, plan.run.pr)}\nGRADE_SLOT_${slot}_PATH=${directory}\n`,
        )
      }
      results.push({name, slot, meta, change, addedItems, corrected: report.corrected})
    } catch (error) {
      results.push({name, error: errorMessage(error)})
    }
  }
  const state: State = {results, errors, naming}
  await writeFile(path.join(out, 'state.json'), `${JSON.stringify(state, null, 2)}\n`)
}

async function commandSummarize(values: OutputOptions, env: NodeJS.ProcessEnv) {
  const out = path.resolve(values.out)
  const plan = (await readJson(path.join(values.plan, 'plan.json'))) as Plan
  const {results, errors, naming} = (await readJson(path.join(out, 'state.json'))) as State
  const run = {...plan.run, ...runContext(env), sha: plan.run.sha}
  for (const result of results) {
    if (!result.slot) continue
    result.artifactUrl = env[`ARTIFACT_URL_${result.slot}`] || run.url
    const slug = plan.entries.find(entry => entry.name === result.name)?.slug
    const reportPath = path.join(out, 'bundles', slug ?? '', 'report.md')
    if (slug && existsSync(reportPath)) result.reportMarkdown = await readFile(reportPath, 'utf8')
  }
  const summary = renderSummary({
    entries: plan.entries,
    results,
    run,
    errors,
    naming,
  })
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  process.stdout.write(`${summary}\n`)
  const failed = results.filter(result => result.error)
  for (const result of failed) process.stdout.write(`::warning::${result.name}: ${result.error}\n`)
  const recorded = results.filter(result => result.meta).length
  if (recorded < plan.batch.length) {
    process.stdout.write(`::error::Recorded ${recorded} of ${plan.batch.length} planned grades\n`)
    process.exitCode = 1
  }
}

// The component's changes since its previous audit, so the grader can tell which verdicts to re-check.
// The agent's checkout is shallow and its firewall blocks fetches, so this runs before the agent.
export function sourceDiff({
  from,
  to,
  directory,
  root = repoRoot,
}: {
  from: string | null | undefined
  to: string
  directory: string
  root?: string
}) {
  if (!from || from === to) return null
  try {
    for (const sha of [from, to]) {
      try {
        git(['cat-file', '-e', `${sha}^{commit}`], root)
      } catch {
        git(['fetch', '--no-tags', '--depth=1', 'origin', sha], root)
      }
    }
    return git(['diff', '--no-color', from, to, '--', directory], root)
  } catch {
    return `Could not diff ${directory} between ${from} and ${to}. Re-check every row.`
  }
}

const sameInputs = (a: Fingerprint['inputs'] | undefined, b: Fingerprint['inputs'] | undefined) =>
  Boolean(a && b) && gradingInputs.every(input => a?.[input] === b?.[input])

export async function commandPrepare(values: OutputOptions) {
  const {run, batch, entries} = (await readJson(path.join(values.plan, 'plan.json'))) as Plan
  assert(batch.length >= 1 && batch.length <= maxBatchSize, `Expected 1 to ${maxBatchSize} components`)
  await mkdir(values.out, {recursive: true})
  const sourceSha = run.sourceSha ?? run.sha
  for (const name of batch) {
    componentSlug(name)
    const base = name.replace(/\s+/g, '-')
    const entry = entries.find(item => item.name === name)
    const previous = entry?.previous
    const audit = previous && path.join(values.plan, previous.directory, 'audit.json')
    if (!audit || !existsSync(audit)) continue
    await writeFile(path.join(values.out, `${base}.previous.json`), await readFile(audit))
    // Without a diff the grader re-checks every row, so a rubric or grader change regrades in full.
    if (!sameInputs(previous.meta?.inputs, entry.inputs)) continue
    const diff = sourceDiff({from: previous.meta?.sourceSha, to: sourceSha, directory: entry.directory})
    if (diff) await writeFile(path.join(values.out, `${base}.diff`), `${diff}\n`)
  }
  await writeFile(path.join(values.out, 'components.json'), JSON.stringify({components: batch, sourceSha}))
}

// PR runs grade the PR's component code with main's grader and harness.
async function commandCheckout(values: Pick<OutputOptions, 'plan'>) {
  const {run} = (await readJson(path.join(values.plan, 'plan.json'))) as Plan
  if (!run.pr) return
  assert(run.sourceSha, 'PR plan is missing the source SHA')
  git(['fetch', '--no-tags', '--depth=1', 'origin', run.sourceSha])
  git(['restore', `--source=${run.sourceSha}`, '--', 'packages/react/src'])
  git(['restore', '--source=HEAD', '--', harnessFile])
}

const usage = `Usage:
  node script/component-api-health.ts plan --out <dir> [--components "A, B"] [--force] [--batch-size N] [--pr N]
  node script/component-api-health.ts prepare --plan <dir> --out <dir>
  node script/component-api-health.ts checkout --plan <dir>
  node script/component-api-health.ts record --plan <dir> --input <agent dir> --out <dir>
  node script/component-api-health.ts summarize --plan <dir> --out <dir>

plan reads earlier artifacts when GITHUB_TOKEN and DEFAULT_BRANCH are set.`

async function main(argv: Array<string>, env: NodeJS.ProcessEnv) {
  const {values, positionals} = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: {type: 'string'},
      plan: {type: 'string'},
      input: {type: 'string'},
      components: {type: 'string'},
      force: {type: 'boolean', default: false},
      'batch-size': {type: 'string'},
      pr: {type: 'string'},
    },
  })
  const [command] = positionals
  assert(positionals.length === 1, usage)
  if (command === 'checkout') {
    assert(values.plan, usage)
    return commandCheckout({plan: values.plan})
  }
  assert(values.out, usage)
  if (command === 'plan') {
    return commandPlan({...values, out: values.out}, env)
  }
  assert(values.plan, usage)
  const output = {plan: values.plan, out: values.out}
  if (command === 'prepare') {
    return commandPrepare(output)
  }
  if (command === 'record') {
    assert(values.input, usage)
    return commandRecord({...output, input: values.input}, env)
  }
  if (command === 'summarize') {
    return commandSummarize(output, env)
  }
  throw new Error(usage)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await main(process.argv.slice(2), process.env)
  } catch (error) {
    process.stderr.write(`${errorMessage(error)}\n`)
    process.exitCode = 1
  }
}
