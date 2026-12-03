// Nightly component API health run. Run artifacts are the record: one `component-api-grade-<slug>`
// artifact per graded component. Each run reads the latest artifacts from earlier runs, grades only
// components whose inputs changed, and writes a job summary plus a dry-run preview of the issues.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import {appendFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {assert, rubricVersion} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {
  checkSourceSha,
  componentSlug,
  crossCheckDeterministic,
  loadReport,
  renderComponentBody,
  renderIssuePreview,
  renderSummary,
  scoreText,
  summarizeAudit,
  verifyCitations,
} from './component-api-report.mjs'

export const artifactPrefix = 'component-api-grade-'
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

export const productionStorybook = 'https://primer.style/react/storybook/'

// The deployed Storybook for the graded commit. The default branch deploys to primer.style, and
// each pull request commit deploys a `storybook-preview-<number>` environment. `matches` is true
// only when the deployed build comes from the graded commit.
export async function findStorybook({api, sha, branch, defaultBranch}) {
  if (branch === defaultBranch) {
    const {workflow_runs: runs} = await api.get(
      `/actions/workflows/deploy_production.yml/runs?branch=${encodeURIComponent(branch)}&status=success&per_page=1`,
    )
    const builtFrom = runs[0]?.head_sha ?? null
    return {url: productionStorybook, builtFrom, matches: builtFrom === sha}
  }
  for (const deployment of await api.get(`/deployments?sha=${sha}&per_page=20`)) {
    if (!deployment.environment.startsWith('storybook-preview-')) continue
    const [status] = await api.get(`/deployments/${deployment.id}/statuses?per_page=1`)
    if (status?.state === 'success' && status.environment_url) {
      return {url: status.environment_url, builtFrom: sha, matches: true}
    }
  }
  return {url: null, builtFrom: null, matches: false}
}

function createApi({apiUrl, repository, token, fetchImpl = fetch}) {
  const root = `${apiUrl.replace(/\/$/, '')}/repos/${repository}`
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }
  return {
    async get(endpoint) {
      const response = await fetchImpl(`${root}${endpoint}`, {headers})
      assert(response.ok, `GET ${endpoint} failed (${response.status})`)
      return response.json()
    },
    async download(endpoint, file) {
      const response = await fetchImpl(`${root}${endpoint}`, {headers, redirect: 'follow'})
      assert(response.ok, `GET ${endpoint} failed (${response.status})`)
      await writeFile(file, Buffer.from(await response.arrayBuffer()))
    },
  }
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'))
}

async function downloadPrevious({api, artifact, directory}) {
  await mkdir(directory, {recursive: true})
  const zip = path.join(directory, '..', `${artifact.name}.zip`)
  await api.download(`/actions/artifacts/${artifact.id}/zip`, zip)
  execFileSync('unzip', ['-o', '-q', zip, '-d', directory])
  await rm(zip, {force: true})
  const meta = await readJson(path.join(directory, 'meta.json'))
  assert(meta.schema === metaSchema, `${artifact.name}: unsupported meta schema`)
  return meta
}

function writeOutput(name, value) {
  if (!process.env.GITHUB_OUTPUT) return
  return appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`)
}

function runContext(env) {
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

function parseComponentList(value) {
  if (!value) return null
  const names = value
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)
  for (const name of names) componentSlug(name)
  return names
}

async function previewIssues(reports, run, out, naming) {
  const preview = renderIssuePreview({reports, run, repoUrl: run.repoUrl, naming})
  await writeFile(path.join(out, 'issue-preview.md'), `${preview}\n`)
}

// Loads the last graded audit for each component, for the issue preview. Audits that no longer pass
// the calculator (for example after a rubric change) are left out.
async function loadRecordedReports(entries, planDirectory, errors) {
  const reports = []
  for (const entry of entries) {
    if (!entry.previous) continue
    const directory = path.join(planDirectory, entry.previous.directory)
    try {
      reports.push(loadReport(await readFile(path.join(directory, 'audit.json'), 'utf8')))
    } catch (error) {
      errors.push(`${entry.name}: last recorded audit left out of the issue preview: ${error.message}`)
    }
  }
  return reports
}

async function commandPlan(values, env) {
  const out = path.resolve(values.out)
  await mkdir(out, {recursive: true})
  const run = runContext(env)
  const all = await listComponents()
  const requested = parseComponentList(values.components)
  if (requested) {
    const known = new Set(all.map(component => component.name))
    for (const name of requested) assert(known.has(name), `Unknown component: ${name}`)
  }
  const components = all
    .filter(component => !requested || requested.includes(component.name))
    .map(component => ({...component, slug: componentSlug(component.name), ...fingerprintComponent(component)}))

  const errors = []
  let storybook = {url: null, builtFrom: null, matches: false}
  if (env.GITHUB_TOKEN && env.DEFAULT_BRANCH) {
    const api = createApi({
      apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
      repository: run.repository,
      token: env.GITHUB_TOKEN,
    })
    try {
      storybook = await findStorybook({
        api,
        sha: run.sha,
        branch: env.GITHUB_REF_NAME,
        defaultBranch: env.DEFAULT_BRANCH,
      })
    } catch (error) {
      errors.push(`Could not find the deployed Storybook: ${error.message}`)
    }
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
        errors.push(`${component.name}: could not read the last artifact: ${error.message}`)
      }
    }
  } else {
    errors.push('No GITHUB_TOKEN or DEFAULT_BRANCH, so earlier results were not read')
  }

  const {entries, batch} = planRun(components, {
    force: values.force,
    batchSize: Number(values['batch-size'] ?? maxBatchSize),
  })
  await writeFile(path.join(out, 'plan.json'), `${JSON.stringify({run, storybook, entries, batch, errors}, null, 2)}\n`)
  await writeOutput('grade_count', String(batch.length))
  await writeOutput('components', JSON.stringify(batch))
  await writeOutput('storybook', JSON.stringify(storybook))

  if (batch.length === 0) {
    const summary = renderSummary({entries, results: [], run, storybook, errors, previewName: values['preview-name']})
    if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
    await previewIssues(await loadRecordedReports(entries, out, errors), run, out)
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

async function loadGradedReport({name, input, run, runChecks, harnessReport, docGen}) {
  const base = name.replace(/\s+/g, '-')
  const auditPath = path.join(input, `${base}.audit.json`)
  const skippedPath = path.join(input, `${base}.skipped.md`)
  if (!existsSync(auditPath) && existsSync(skippedPath)) {
    throw new Error((await readFile(skippedPath, 'utf8')).trim().slice(0, 300))
  }
  assert(existsSync(auditPath), 'no audit file was written')
  const report = loadReport(await readFile(auditPath, 'utf8'))
  assert(report.audit.component === name, `audit is for ${report.audit.component}`)
  checkSourceSha(report, run.sha)
  await verifyCitations(report, repoRoot)
  report.checkOutput = await runChecks({component: name, repoRoot, harnessReport, docGen})
  // This job has no dependencies installed, so TYPE-01 comes from the agent job's check step.
  const agentChecksPath = path.join(input, `${base}.checks.json`)
  if (existsSync(agentChecksPath)) {
    const typeRow = (await readJson(agentChecksPath)).checks?.find(row => row.id === 'TYPE-01')
    if (typeRow)
      report.checkOutput.checks = report.checkOutput.checks.map(row => (row.id === 'TYPE-01' ? typeRow : row))
  }
  crossCheckDeterministic(report, report.checkOutput)
  return report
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

// A repository-wide count from the most recent earlier artifact that recorded it.
export function lastCount(entries, key) {
  const metas = entries
    .map(entry => entry.previous?.meta)
    .filter(meta => typeof meta?.[key] === 'number')
    .sort((a, b) => String(b.gradedAt).localeCompare(String(a.gradedAt)))
  return metas[0]?.[key] ?? null
}

async function commandRecord(values, env) {
  const out = path.resolve(values.out)
  const plan = await readJson(path.join(values.plan, 'plan.json'))
  const run = {...plan.run, ...runContext(env), startedAt: plan.run.startedAt, sha: plan.run.sha}
  const {runChecks, readInventory, namingSummary, docsMismatches, docGenVsRuntime, positionalCallbacks} = await import(
    pathToFileURL(path.join(repoRoot, 'script/component-api-checks.mjs')).href
  )
  const errors = [...plan.errors]
  // The agent job runs the merge harness and the inventory test into one Vitest JSON report.
  const harnessPath = path.join(values.input, 'harness.json')
  const harnessReport = existsSync(harnessPath) ? await readJson(harnessPath) : undefined
  if (!harnessReport) errors.push('No harness report, so harness-backed checks were not cross-checked')
  // The agent job writes doc-gen's parts and props. This job has no TypeScript to compute them.
  const docGenPath = path.join(values.input, 'docgen.json')
  const docGen = existsSync(docGenPath) ? await readJson(docGenPath) : {components: []}
  if (!existsSync(docGenPath)) errors.push('No doc-gen output, so parts and props came from docs.json only')
  const inventory = harnessReport ? readInventory(harnessReport) : null
  const mismatches = docsMismatches(docGen)
  const crossCheck = inventory ? docGenVsRuntime(docGen, inventory) : null
  const callbacks = positionalCallbacks(docGen)
  const naming = docGen.components.length
    ? {
        ...namingSummary(docGen),
        docsMismatches: mismatches.count,
        propDifferences: mismatches.propDifferences,
        ...(crossCheck ? {docGenVsRuntime: crossCheck.count, noDocsFile: crossCheck.noDocsFile.length} : {}),
        positionalCallbacks: callbacks.length,
        positionalCallbacksBefore: lastCount(plan.entries, 'positionalCallbacks'),
      }
    : null
  await mkdir(out, {recursive: true})
  const artifacts = {
    'docgen.json': docGen,
    'docs-mismatches.json': mismatches,
    'positional-callbacks.json': callbacks,
    ...(inventory ? {'inventory.json': inventory, 'docgen-vs-runtime.json': crossCheck} : {}),
  }
  for (const [file, data] of Object.entries(artifacts))
    await writeFile(path.join(out, file), `${JSON.stringify(data, null, 2)}\n`)
  const results = []
  let slot = 0
  for (const name of plan.batch) {
    const entry = plan.entries.find(item => item.name === name)
    try {
      const report = await loadGradedReport({name, input: values.input, run, runChecks, harnessReport, docGen})
      const meta = {...buildMeta({report, fingerprint: entry, run}), positionalCallbacks: naming?.positionalCallbacks}
      const change = compareResults(entry.previous?.meta ?? null, meta)
      const addedKeys = new Set(change.added.map(item => item.key))
      const addedItems = summarizeAudit(report.audit, report.grade).toFix.filter(item =>
        addedKeys.has(findingKey(item)),
      )
      slot += 1
      const directory = path.join(out, 'bundles', entry.slug)
      await mkdir(directory, {recursive: true})
      for (const [file, content] of Object.entries(bundleFiles({report, meta, run}))) {
        await writeFile(path.join(directory, file), content)
      }
      if (env.GITHUB_ENV) {
        await appendFile(
          env.GITHUB_ENV,
          `GRADE_SLOT_${slot}_NAME=${artifactPrefix}${entry.slug}\nGRADE_SLOT_${slot}_PATH=${directory}\n`,
        )
      }
      results.push({name, slot, meta, change, addedItems, report})
    } catch (error) {
      results.push({name, error: error.message})
    }
  }
  const state = results.map(result => Object.fromEntries(Object.entries(result).filter(([key]) => key !== 'report')))
  const recorded = await loadRecordedReports(
    plan.entries.filter(entry => !results.some(result => result.name === entry.name && result.meta)),
    values.plan,
    errors,
  )
  const reports = [...recorded, ...results.filter(result => result.report).map(result => result.report)]
  await previewIssues(reports, run, out, naming)
  await writeFile(path.join(out, 'state.json'), `${JSON.stringify({results: state, errors, naming}, null, 2)}\n`)
}

async function commandSummarize(values, env) {
  const out = path.resolve(values.out)
  const plan = await readJson(path.join(values.plan, 'plan.json'))
  const {results, errors, naming} = await readJson(path.join(out, 'state.json'))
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
    storybook: plan.storybook,
    errors,
    previewName: values['preview-name'],
    naming,
  })
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  process.stdout.write(`${summary}\n`)
  const failed = results.filter(result => result.error)
  for (const result of failed) process.stdout.write(`::warning::${result.name}: ${result.error}\n`)
}

const usage = `Usage:
  node script/component-api-health.mjs plan --out <dir> [--components "A, B"] [--force] [--batch-size N]
  node script/component-api-health.mjs record --plan <dir> --input <agent dir> --out <dir>
  node script/component-api-health.mjs summarize --plan <dir> --out <dir>

plan reads earlier artifacts when GITHUB_TOKEN and DEFAULT_BRANCH are set. Nothing here writes to issues.`

async function main(argv, env) {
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
      'preview-name': {type: 'string', default: 'component-api-issue-preview'},
    },
  })
  const [command] = positionals
  assert(positionals.length === 1 && values.out, usage)
  if (command === 'plan') return commandPlan(values, env)
  assert(values.plan, usage)
  if (command === 'record') {
    assert(values.input, usage)
    return commandRecord(values, env)
  }
  if (command === 'summarize') return commandSummarize(values, env)
  throw new Error(usage)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await main(process.argv.slice(2), process.env)
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
