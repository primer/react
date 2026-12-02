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
import * as calculator from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {
  checkReportScope,
  componentSlug,
  createDryRunApi,
  createLinks,
  crossCheckDeterministic,
  findingLine,
  markdownText,
  proseText,
  renderComponentBody,
  renderDryRunPlan,
  scoreText,
  summarizeAudit,
  syncComponentHealth,
  validateReportInput,
  verifyCitations,
} from './component-api-grade-report.mjs'

export const artifactPrefix = 'component-api-grade-'
export const workflowFile = 'component-api-health.lock.yml'
export const maxBatchSize = 5
const metaSchema = 1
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

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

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
    title: item.finding?.title ?? item.title ?? null,
  }))
}

export function buildMeta({report, fingerprint, run}) {
  const summary = summarizeAudit(report.audit, report.grade)
  return {
    schema: metaSchema,
    component: report.audit.component,
    slug: report.slug,
    fingerprint: fingerprint.fingerprint,
    source: fingerprint.source,
    inputs: fingerprint.inputs,
    sourceSha: report.audit.sourceSha,
    rubricVersion: calculator.rubricVersion,
    gradedAt: run.startedAt,
    runId: run.id,
    runUrl: run.url,
    score: scoreText(report.grade),
    scoreRange: report.grade.scoreRange,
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

function changeText(change) {
  if (change.kind === 'new') return `First grade · ${change.added.length} to fix`
  const parts = []
  if (change.scoreBefore !== change.scoreAfter) parts.push(`${change.scoreBefore} → ${change.scoreAfter}`)
  if (change.statusBefore !== change.statusAfter) {
    parts.push(`${capitalize(change.statusBefore)} → ${capitalize(change.statusAfter)}`)
  }
  if (change.added.length > 0) parts.push(`${change.added.length} new`)
  if (change.resolved.length > 0) parts.push(`${change.resolved.length} fixed`)
  return parts.length > 0 ? parts.join(' · ') : 'Regraded, same result'
}

function capitalize(value) {
  const text = String(value ?? '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function link(text, url) {
  return url ? `[${text}](${url})` : text
}

function shortSha(sha) {
  return sha ? `\`${String(sha).slice(0, 7)}\`` : 'unknown commit'
}

// The job summary: every component with its current result, then details for what changed this run.
export function renderSummary({entries, results, run, errors = [], previewName}) {
  const links = createLinks(run.sha, run.repoUrl)
  const graded = results.filter(result => result.meta)
  const failed = results.filter(result => result.error)
  const count = decision => entries.filter(entry => entry.decision === decision).length
  const lines = [
    '# Component API health',
    '',
    `[Rubric](${links.rubric}) ${calculator.rubricVersion} at ${shortSha(run.sha)} · [ADR-026](${links.adr}) · Graded: ${graded.length} · Unchanged: ${count('unchanged')} · Queued: ${count('queued')}${failed.length > 0 ? ` · Failed: ${failed.length}` : ''}`,
    '',
    `Issues are not written. The planned issues are in the \`${previewName}\` artifact.`,
    '',
    '| Component | Score | Evidence | Change since last run | Artifact |',
    '| :-- | :-- | :-- | :-- | :-- |',
  ]
  const byName = new Map(results.map(result => [result.name, result]))
  for (const entry of entries) {
    const result = byName.get(entry.name)
    const previous = entry.previous
    let meta = previous?.meta ?? null
    let change
    let artifact = previous ? link(`${shortSha(previous.meta.sourceSha)}`, previous.artifactUrl) : '—'
    if (result?.meta) {
      meta = result.meta
      change = changeText(result.change)
      artifact = link('this run', result.artifactUrl)
    } else if (result?.error) {
      change = `Not graded, kept last result: ${proseText(result.error)}`
    } else if (entry.decision === 'unchanged') {
      change = 'Unchanged'
    } else {
      change = `Queued: ${entry.reason}`
    }
    lines.push(
      `| ${markdownText(entry.name)} | ${meta ? markdownText(meta.score) : '—'} | ${meta ? capitalize(meta.status) : '—'} | ${change} | ${artifact} |`,
    )
  }

  const changed = graded.filter(result => result.change.added.length > 0 || result.change.resolved.length > 0)
  if (changed.length > 0) lines.push('', '## Changes')
  for (const result of changed) {
    lines.push('', `### ${markdownText(result.name)}`, '')
    if (result.change.added.length > 0) {
      lines.push(`**New** (${result.change.added.length})`, '')
      for (const item of result.addedItems) {
        lines.push(
          findingLine(item, {repoUrl: run.repoUrl, sourceSha: result.meta.sourceSha, links}, {checkbox: false}),
        )
      }
      lines.push('')
    }
    if (result.change.resolved.length > 0) {
      lines.push(`**Fixed since last run** (${result.change.resolved.length})`, '')
      for (const item of result.change.resolved) {
        const checks = item.checkIds.map(id => `**${link(`\`${id}\``, links.check(id)?.url)}**`).join(', ')
        lines.push(`- ${checks}: ${proseText(item.title ?? '')}`)
      }
      lines.push('')
    }
  }

  if (errors.length > 0) {
    lines.push('', '## Problems', '')
    for (const error of errors) lines.push(`- ${markdownText(error)}`)
  }
  return lines.join('\n')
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
    docsRef: env.GITHUB_SHA || git(['rev-parse', 'HEAD']),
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

async function previewIssues(reports, run, out) {
  const api = createDryRunApi()
  const previewRun = {url: run.url, docsRef: run.sha}
  if (reports.length > 0) await syncComponentHealth({reports, api, run: previewRun, repoUrl: run.repoUrl})
  const plan =
    reports.length > 0
      ? renderDryRunPlan(api.operations)
      : '# Component API health sync: dry run\n\nNo graded components yet.'
  await writeFile(path.join(out, 'issue-preview.md'), `${plan}\n`)
}

// Loads the last graded audit for each component, for the issue preview. Audits that no longer pass
// the calculator (for example after a rubric change) are left out.
async function loadRecordedReports(entries, planDirectory, errors) {
  const reports = []
  for (const entry of entries) {
    if (!entry.previous) continue
    const directory = path.join(planDirectory, entry.previous.directory)
    try {
      const auditJson = await readFile(path.join(directory, 'audit.json'), 'utf8')
      const scorecardPath = path.join(directory, 'scorecard.md')
      reports.push(
        validateReportInput({
          auditJson,
          scorecardMarkdown: existsSync(scorecardPath) ? await readFile(scorecardPath, 'utf8') : null,
        }),
      )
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
  if (env.GITHUB_TOKEN && env.DEFAULT_BRANCH) {
    const api = createApi({
      apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
      repository: run.repository,
      token: env.GITHUB_TOKEN,
    })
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
  await writeFile(path.join(out, 'plan.json'), `${JSON.stringify({run, entries, batch, errors}, null, 2)}\n`)
  await writeOutput('grade_count', String(batch.length))
  await writeOutput('components', JSON.stringify(batch))

  if (batch.length === 0) {
    const summary = renderSummary({entries, results: [], run, errors, previewName: values['preview-name']})
    if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
    await previewIssues(await loadRecordedReports(entries, out, errors), run, out)
    console.log(summary)
  } else {
    const names = batch.join(', ')
    if (env.GITHUB_STEP_SUMMARY) {
      await appendFile(
        env.GITHUB_STEP_SUMMARY,
        `Grading ${batch.length} component(s): ${names}. Results are in the record job summary.\n`,
      )
    }
    console.log(`Grading ${names}`)
  }
  for (const error of errors) console.log(`::warning::${error}`)
}

async function loadGradedReport({name, input, run, runChecks}) {
  const base = name.replace(/\s+/g, '-')
  const auditPath = path.join(input, `${base}.audit.json`)
  const skippedPath = path.join(input, `${base}.skipped.md`)
  if (!existsSync(auditPath) && existsSync(skippedPath)) {
    throw new Error((await readFile(skippedPath, 'utf8')).trim().slice(0, 300))
  }
  assert(existsSync(auditPath), 'no audit file was written')
  const scorecardPath = path.join(input, `${base}.scorecard.md`)
  const report = validateReportInput({
    auditJson: await readFile(auditPath, 'utf8'),
    scorecardMarkdown: existsSync(scorecardPath) ? await readFile(scorecardPath, 'utf8') : null,
  })
  assert(report.audit.component === name, `audit is for ${report.audit.component}`)
  checkReportScope(report, {sourceSha: run.sha})
  await verifyCitations(report, repoRoot)
  report.checkOutput = runChecks({component: name, repoRoot})
  crossCheckDeterministic(report, report.checkOutput)
  return report
}

// Files in one component's artifact. report.md is the readable result in the issue format.
export function bundleFiles({report, meta, run}) {
  const summary = summarizeAudit(report.audit, report.grade)
  const {body} = renderComponentBody({report, summary, run: {url: run.url, docsRef: run.sha}, repoUrl: run.repoUrl})
  const readable = body
    .split('\n')
    .filter(line => !line.startsWith('<!-- component-api-grade:'))
    .join('\n')
    .replace(
      /Every check result, the scorecard, and the audit JSON are attached to this issue as artifacts\. Earlier runs are linked in the comments\. /,
      '',
    )
  const files = {
    'meta.json': `${JSON.stringify(meta, null, 2)}\n`,
    'report.md': `# ${report.audit.component} API health\n\n${readable}\n`,
    'audit.json': `${JSON.stringify(report.auditPayload ?? report.audit, null, 2)}\n`,
    'calculation.json': `${JSON.stringify(report.grade, null, 2)}\n`,
  }
  if (report.scorecardMarkdown) files['scorecard.md'] = report.scorecardMarkdown
  if (report.checkOutput) files['checks.json'] = `${JSON.stringify(report.checkOutput, null, 2)}\n`
  return files
}

async function commandRecord(values, env) {
  const out = path.resolve(values.out)
  const plan = await readJson(path.join(values.plan, 'plan.json'))
  const run = {...plan.run, ...runContext(env), startedAt: plan.run.startedAt, sha: plan.run.sha}
  const {runChecks} = await import(pathToFileURL(path.join(repoRoot, 'script/component-api-checks.mjs')).href)
  const errors = [...plan.errors]
  const results = []
  let slot = 0
  for (const name of plan.batch) {
    const entry = plan.entries.find(item => item.name === name)
    try {
      const report = await loadGradedReport({name, input: values.input, run, runChecks})
      const meta = buildMeta({report, fingerprint: entry, run})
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
  const state = results.map(({report, ...rest}) => rest)
  const recorded = await loadRecordedReports(
    plan.entries.filter(entry => !results.some(result => result.name === entry.name && result.meta)),
    values.plan,
    errors,
  )
  await previewIssues([...recorded, ...results.filter(result => result.report).map(result => result.report)], run, out)
  await writeFile(path.join(out, 'state.json'), `${JSON.stringify({results: state, errors}, null, 2)}\n`)
}

async function commandSummarize(values, env) {
  const out = path.resolve(values.out)
  const plan = await readJson(path.join(values.plan, 'plan.json'))
  const {results, errors} = await readJson(path.join(out, 'state.json'))
  const run = {...plan.run, ...runContext(env), sha: plan.run.sha}
  for (const result of results) {
    if (result.slot) result.artifactUrl = env[`ARTIFACT_URL_${result.slot}`] || run.url
  }
  const summary = renderSummary({entries: plan.entries, results, run, errors, previewName: values['preview-name']})
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  console.log(summary)
  const failed = results.filter(result => result.error)
  for (const result of failed) console.log(`::warning::${result.name}: ${result.error}`)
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
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
