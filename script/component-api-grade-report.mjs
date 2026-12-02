import {execFileSync} from 'node:child_process'
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import * as calculator from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

const {calculateAudit} = calculator

export const managedLabel = 'component-api-grade'
export const trackingTitle = 'Component API health'
const markerPrefix = 'component-api-grade'
export const trackingMarker = `<!-- ${markerPrefix}:tracking -->`
const statePrefix = `<!-- ${markerPrefix}:state `
const maxInputLength = 60_000
const maxBodyLength = 60_000
const maxArtifactLength = 1_000_000
const issueArtifactsApiVersion = '2026-03-10'
const maxEvidenceLength = 160
const {rubricPath} = calculator

// One sub-issue per component, reused across runs. To open a new sub-issue per run instead, add the
// run ID to `marker` and close the previous run's issue in `syncComponentHealth`.
export const componentIssueStrategy = {
  marker: slug => `<!-- ${markerPrefix}:component:${slug} -->`,
  title: component => `${component} API health`,
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

export function componentSlug(component) {
  assert(
    typeof component === 'string' && /^[A-Za-z0-9][A-Za-z0-9 .-]{0,79}$/.test(component.trim()),
    'Component name must contain only letters, numbers, spaces, periods, and hyphens',
  )
  const normalized = component.trim().replace(/\s+/g, ' ')
  const slug =
    normalized
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'component'
  const hash = createHash('sha256').update(normalized).digest('hex').slice(0, 8)
  return `${slug}-${hash}`
}

// Audit text comes from an agent. Keep it on one line, stop mentions and issue links, and escape
// characters that would change the surrounding Markdown.
function oneLine(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s*\r?\n\s*/g, ' ')
}

function escapeMarkdown(text) {
  return text
    .replace(/([\\`*_[\]<>|~])/g, '\\$1')
    .replace(/@/g, '@\u200b')
    .replace(/#(?=\d)/g, '#\u200b')
}

export function markdownText(value) {
  return escapeMarkdown(oneLine(value)).trim()
}

// Like markdownText, but keeps `code` spans so identifiers render as code. GitHub renders code span
// content literally, so mentions, issue links, and HTML inside a span stay inert. Text outside the
// spans, and any unpaired backtick, is escaped as usual.
export function proseText(value) {
  const text = oneLine(value)
  let result = ''
  let last = 0
  for (const match of text.matchAll(/`([^`]+)`/g)) {
    result += `${escapeMarkdown(text.slice(last, match.index))}\`${match[1]}\``
    last = match.index + match[0].length
  }
  return `${result}${escapeMarkdown(text.slice(last))}`.trim()
}

function sentence(value) {
  const text = proseText(value)
  return text && !/[.!?]$/.test(text) ? `${text}.` : text
}

function truncate(value, length) {
  const text = String(value ?? '')
  return text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`
}

function inlineCode(value) {
  return `\`${String(value).replace(/`/g, "'")}\``
}

function capitalize(value) {
  const text = String(value ?? '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function scoreText(grade) {
  if (!grade.scoreRange) return 'Unknown'
  const {min, max} = grade.scoreRange
  if (min === max) return `${min.toFixed(1)}/100 (${grade.grade})`
  const letters =
    grade.gradeRange.min === grade.gradeRange.max
      ? grade.gradeRange.min
      : `${grade.gradeRange.min}–${grade.gradeRange.max}`
  return `${min.toFixed(1)}–${max.toFixed(1)}/100 (${letters})`
}

function sectionScoreText(section) {
  if (!section.scoreRange) return 'N/A'
  const {min, max} = section.scoreRange
  return min === max ? `${min.toFixed(1)}/5` : `${min.toFixed(1)}–${max.toFixed(1)}/5`
}

function runLabel(runUrl) {
  if (!runUrl) return 'local run'
  const id = runUrl.match(/\/runs\/(\d+)/)?.[1]
  return `[run ${id ?? 'link'}](${runUrl})`
}

function shaLink(sha, repoUrl) {
  return `[${inlineCode(sha.slice(0, 7))}](${repoUrl}/commit/${sha})`
}

function link(text, url) {
  return url ? `[${text}](${url})` : text
}

// Links into the rubric at one commit. Without a full commit SHA, labels render as plain text.
export function createLinks(rubricSha, repoUrl = 'https://github.com/primer/react') {
  const pinned = /^[0-9a-f]{40}$/.test(rubricSha ?? '')
  const references = pinned ? calculator.checkReferences(rubricSha) : {}
  const anchor = id => (pinned && id ? calculator.rubricUrl(rubricSha, id) : null)
  return {
    check: id => references[id] ?? null,
    severity: severity => anchor(calculator.rubricAnchors.severities[severity]),
    classification: name => anchor(calculator.rubricAnchors.classifications[name]),
    section: id => anchor(calculator.rubricAnchors.sections[id]),
    rubric: `${repoUrl}/blob/${pinned ? rubricSha : 'main'}/${rubricPath}`,
    adr: calculator.sourceUrl({doc: 'ADR-026'}),
  }
}

export function checkLabel(id, links) {
  return `**${link(inlineCode(oneLine(id)), links?.check(id)?.url)}**`
}

function ruleLine(checkId, links) {
  const reference = links?.check(checkId)
  if (!reference?.rule) return null
  return `**Rule:** ${link(proseText(reference.rule), reference.sources[0]?.url)}`
}

function citationLink(citation, {repoUrl, sourceSha}) {
  const filePath = String(citation.path ?? '')
  const line = String(citation.line ?? '')
  const label = inlineCode(`${filePath.replace(/^packages\/react\/src\//, '')}:${line}`)
  if (!/^[\w./@+-]+$/.test(filePath) || filePath.split('/').includes('..')) return label
  const lines = line.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
  const plain = /\.mdx?$/.test(filePath) && lines ? '?plain=1' : ''
  const anchor = lines ? `#L${lines[1]}${lines[2] ? `-L${lines[2]}` : ''}` : ''
  return `[${label}](${repoUrl}/blob/${sourceSha}/${filePath}${plain}${anchor})`
}

function validateScorecard(audit, grade, scorecardMarkdown) {
  if (scorecardMarkdown === undefined || scorecardMarkdown === null || scorecardMarkdown.trim() === '') return
  assert(scorecardMarkdown.length <= maxInputLength, 'Scorecard Markdown must be at most 60,000 characters')
  assert(
    scorecardMarkdown.includes(`**Component:** ${audit.component}`),
    'Scorecard component must match the audit JSON',
  )
  assert(
    scorecardMarkdown.toLowerCase().includes(audit.sourceSha.toLowerCase()),
    'Scorecard must include the audited source SHA',
  )
  const activeGradeLine = scorecardMarkdown.split(/\r?\n/).find(line => line.includes('**Active grade:**'))
  if (!activeGradeLine) return
  assert(activeGradeLine.includes(`**Status:** ${grade.status}`), 'Scorecard status must match the calculated grade')
  if (!grade.scoreRange) {
    assert(/\*\*Active grade:\*\*\s*UNKNOWN/.test(activeGradeLine), 'Scorecard grade must match the calculated grade')
    return
  }
  const scoreMatch = activeGradeLine.match(/\*\*Active grade:\*\*\s*([\d.]+)(?:\s*[-–—]\s*([\d.]+))?\s*\/\s*100/i)
  assert(scoreMatch, 'Scorecard must report its active grade as a score out of 100')
  const scoreMin = Number(scoreMatch[1])
  const scoreMax = Number(scoreMatch[2] ?? scoreMatch[1])
  assert(
    scoreMin.toFixed(2) === grade.scoreRange.min.toFixed(2) && scoreMax.toFixed(2) === grade.scoreRange.max.toFixed(2),
    'Scorecard grade must match the calculated grade',
  )
}

export function validateReportInput({auditJson, scorecardMarkdown}) {
  assert(typeof auditJson === 'string' && auditJson.trim().length > 0, 'Audit JSON is required')
  assert(auditJson.length <= maxInputLength, 'Audit JSON must be at most 60,000 characters')

  let auditPayload
  try {
    auditPayload = JSON.parse(auditJson)
  } catch {
    throw new Error('Audit JSON is invalid')
  }

  let audit = auditPayload
  if (Array.isArray(auditPayload?.audits)) {
    assert(auditPayload.audits.length === 1, 'Audit data must contain exactly one component audit')
    audit = auditPayload.audits[0]
    if (auditPayload.auditedSourceSha !== undefined) {
      assert(auditPayload.auditedSourceSha === audit.sourceSha, 'Audit data source SHA must match its component audit')
    }
  }

  const grade = calculateAudit(audit)
  const slug = componentSlug(audit.component)
  validateScorecard(audit, grade, scorecardMarkdown)
  return {audit, auditPayload, grade, slug, scorecardMarkdown: scorecardMarkdown || null}
}

// Turns a validated audit into the lists people act on. Iterates whatever checks the audit has, so
// rubric changes need no code change here.
export function summarizeAudit(audit, grade = calculateAudit(audit)) {
  const targetFindings = new Map(audit.findings.map(finding => [finding.id, finding]))
  const candidateFindings = new Map(audit.candidateFindings.map(finding => [finding.id, finding]))
  const candidateTitles = new Map((grade.candidates ?? []).map(candidate => [candidate.id, candidate.title]))

  const toFixById = new Map()
  for (const row of audit.checks) {
    if (row.verdict !== 'GAP' && row.verdict !== 'COVERED') continue
    const finding = targetFindings.get(row.findingId)
    if (finding?.status !== 'OPEN') continue
    const item = toFixById.get(finding.id) ?? {kind: 'gap', checkIds: [], finding, evidence: row.evidence}
    item.checkIds.push(row.id)
    toFixById.set(finding.id, item)
  }
  for (const finding of audit.contractFindings ?? []) {
    if (finding.status !== 'OPEN') continue
    toFixById.set(finding.id, {kind: 'defect', checkIds: [finding.checkId], finding})
  }
  const severityRank = {BLOCK: 0, FIX: 1, NIT: 2}
  const toFix = [...toFixById.values()].sort(
    (a, b) => (severityRank[a.finding.severity] ?? 3) - (severityRank[b.finding.severity] ?? 3),
  )

  const optional = audit.candidateChecks
    .filter(row => row.verdict === 'GAP')
    .map(row => ({
      kind: 'candidate',
      checkIds: [row.id],
      title: candidateTitles.get(row.id),
      finding: candidateFindings.get(row.findingId),
      evidence: row.evidence,
    }))
    .filter(item => item.finding?.status !== 'CLOSED')

  const needsEvidence = audit.checks
    .filter(row => row.verdict === 'NOT MEASURED' || row.verdict === 'UNRESOLVED')
    .map(row => ({checkId: row.id, verdict: row.verdict, reason: row.reason}))

  const done = toFix.length === 0 && needsEvidence.length === 0 && audit.pendingHuman !== true
  return {toFix, optional, needsEvidence, pendingHuman: audit.pendingHuman === true, done}
}

function encodeState(state) {
  return `${statePrefix}${JSON.stringify(state).replace(/--/g, '-\\u002d')} -->`
}

export function readIssueState(issue) {
  const body = issue?.body ?? ''
  const start = body.indexOf(statePrefix)
  if (start < 0) return null
  const end = body.indexOf(' -->', start + statePrefix.length)
  if (end < 0) return null
  try {
    return JSON.parse(body.slice(start + statePrefix.length, end))
  } catch {
    return null
  }
}

// One finding as a checklist item with Gap, Rule, Evidence, and Fix lines. `context` holds repoUrl,
// sourceSha (for evidence links), and links (from createLinks).
export function findingLine(item, context, {checkbox = true} = {}) {
  const {finding} = item
  const {links} = context
  const checks = item.checkIds.map(id => checkLabel(id, links)).join(', ')
  const tags = []
  if (finding?.severity) tags.push(link(markdownText(finding.severity), links?.severity(finding.severity)))
  if (item.kind === 'defect') tags.push(link('Defect', links?.classification('DEFECT')))
  const evidence = finding?.citations?.length
    ? finding.citations.map(citation => citationLink(citation, context)).join(', ')
    : sentence(truncate(item.evidence, maxEvidenceLength))
  const lines = [
    `- ${checkbox ? '[ ] ' : ''}${[checks, ...tags].join(' · ')}`,
    `  - **Gap:** ${sentence(finding?.title ?? item.title ?? 'Gap')}`,
  ]
  const rule = ruleLine(item.checkIds[0], links)
  if (rule) lines.push(`  - ${rule}`)
  lines.push(`  - **Evidence:** ${evidence}`)
  if (finding?.additiveFix) lines.push(`  - **Fix:** ${sentence(finding.additiveFix)}`)
  return lines.join('\n')
}

export function evidenceLine(item, links) {
  const verdict = item.verdict === 'NOT MEASURED' ? 'not measured' : 'unresolved'
  return `- ${checkLabel(item.checkId, links)} ${verdict}: ${sentence(item.reason ?? 'No reason recorded')}`
}

function checkTitle(id, optional) {
  const catalog = optional ? calculator.candidateChecks : calculator.checks
  return catalog?.[id]?.title ?? ''
}

export function checkTable(audit, links) {
  const lines = ['| Check | What it checks | Result | Evidence |', '| :-- | :-- | :-- | :-- |']
  const rows = [
    ...audit.checks.map(row => ({row, optional: false})),
    ...audit.candidateChecks.map(row => ({row, optional: true})),
  ]
  for (const {row, optional} of rows) {
    const detail = ['PASS', 'GAP', 'COVERED'].includes(row.verdict) ? row.evidence : (row.reason ?? row.evidence)
    lines.push(
      `| ${link(inlineCode(oneLine(row.id)), links?.check(row.id)?.url)}${optional ? ' (optional)' : ''} | ${markdownText(checkTitle(row.id, optional))} | ${markdownText(row.verdict)} | ${markdownText(truncate(detail, maxEvidenceLength))} |`,
    )
  }
  return lines
}

export function renderComponentBody({report, summary, run, repoUrl}) {
  const {audit, grade, slug} = report
  const links = createLinks(run.docsRef, repoUrl)
  const context = {repoUrl, sourceSha: audit.sourceSha, links}
  const state = {
    component: audit.component,
    score: scoreText(grade),
    status: grade.status,
    toFix: summary.toFix.length,
    needsEvidence: summary.needsEvidence.length + (summary.pendingHuman ? 1 : 0),
    optional: summary.optional.length,
    done: summary.done,
    sourceSha: audit.sourceSha,
    runUrl: run.url ?? null,
  }
  const lines = [
    componentIssueStrategy.marker(slug),
    encodeState(state),
    `**Score:** ${scoreText(grade)} · **Evidence:** ${capitalize(grade.status)} · **Source:** ${shaLink(audit.sourceSha, repoUrl)} · **Updated by:** ${runLabel(run.url)}`,
    '',
  ]

  if (summary.done) {
    lines.push('Nothing left to fix. This issue reopens if a later run finds a gap.', '')
  }

  lines.push(`### To fix (${summary.toFix.length})`, '')
  if (summary.toFix.length === 0) lines.push('None.')
  for (const item of summary.toFix) lines.push(findingLine(item, context))
  lines.push('')

  if (summary.needsEvidence.length > 0 || summary.pendingHuman) {
    lines.push(`### Needs evidence (${state.needsEvidence})`, '')
    lines.push('The result stays provisional until these have evidence.', '')
    for (const item of summary.needsEvidence) lines.push(evidenceLine(item, links))
    if (summary.pendingHuman) lines.push('- Human review of agent judgment is pending.')
    lines.push('')
  }

  if (summary.optional.length > 0) {
    lines.push(`### Optional (${summary.optional.length})`, '')
    lines.push(
      `${link('Candidate checks', links.classification('CANDIDATE'))}. They do not change the score or block closing this issue.`,
      '',
    )
    for (const item of summary.optional) lines.push(findingLine(item, context))
    lines.push('')
  }

  lines.push('### Areas', '', '| Area | Score | Open findings |', '| :-- | :-- | --: |')
  for (const section of grade.sections) {
    lines.push(
      `| ${link(markdownText(section.name), links.section(section.id))} | ${sectionScoreText(section)} | ${section.findings} |`,
    )
  }
  lines.push('')

  lines.push(
    `Every check result, the scorecard, and the audit JSON are attached to this issue as artifacts. Earlier runs are linked in the comments. Graded with the [component API rubric](${links.rubric}) and [ADR-026](${links.adr}).`,
  )

  const body = lines.join('\n')
  assert(body.length <= maxBodyLength, `${audit.component}: rendered issue body is too long`)
  return {body, state}
}

function fenced(content, language) {
  const longestRun = Math.max(2, ...(String(content).match(/`+/g) ?? []).map(run => run.length))
  const fence = '`'.repeat(longestRun + 1)
  return `${fence}${language}\n${content}\n${fence}`
}

function neutralizeMentions(text) {
  return String(text).replace(/@(?=[A-Za-z0-9])/g, '@\u200b')
}

// Run details for the component issue. Each artifact is replaced by name on the next run, so the issue
// always holds the latest details and older runs stay in their workflow run artifacts.
export function componentArtifacts(report, run) {
  const {audit, auditPayload, scorecardMarkdown, checkOutput} = report
  const artifacts = [
    {
      type: 'generic',
      name: 'Check results',
      body: [`Source: ${audit.sourceSha}`, '', ...checkTable(audit, createLinks(run.docsRef))].join('\n'),
    },
  ]
  if (scorecardMarkdown)
    artifacts.push({type: 'generic', name: 'Scorecard', body: neutralizeMentions(scorecardMarkdown)})
  artifacts.push({
    type: 'generic',
    name: 'Audit JSON',
    body: fenced(JSON.stringify(auditPayload ?? audit, null, 2), 'json'),
  })
  if (checkOutput) {
    artifacts.push({
      type: 'generic',
      name: 'Deterministic checks',
      body: fenced(JSON.stringify(checkOutput, null, 2), 'json'),
    })
  }
  if (run.url) artifacts.push({type: 'link', name: 'Latest workflow run', body: run.url})
  for (const artifact of artifacts) {
    assert(artifact.body.length <= maxArtifactLength, `${audit.component}: ${artifact.name} artifact is too long`)
  }
  return artifacts
}

async function upsertArtifacts(api, issueNumber, artifacts) {
  const existing = new Map()
  for (const artifact of await api.listIssueArtifacts(issueNumber)) {
    const match = existing.get(artifact.name)
    if (!match || artifact.number < match.number) existing.set(artifact.name, artifact)
  }
  for (const artifact of artifacts) {
    const match = existing.get(artifact.name)
    if (match && match.type !== artifact.type) {
      throw new Error(`Artifact "${artifact.name}" already has type ${match.type}`)
    }
    if (match) await api.updateIssueArtifact(issueNumber, match.number, {name: artifact.name, body: artifact.body})
    else await api.createIssueArtifact(issueNumber, artifact)
  }
}

export function renderHistoryComment(previous, repoUrl) {
  const parts = [
    `**${markdownText(previous.score)}**`,
    capitalize(previous.status),
    `${previous.toFix} to fix`,
    `${previous.needsEvidence} ${previous.needsEvidence === 1 ? 'needs' : 'need'} evidence`,
  ]
  const source = /^[0-9a-f]{40}$/i.test(previous.sourceSha ?? '')
    ? ` Source ${shaLink(previous.sourceSha, repoUrl)}.`
    : ''
  const run = previous.runUrl ? ` From ${runLabel(previous.runUrl)}.` : ''
  return `Previous result: ${parts.join(', ')}.${source}${run}`
}

// Builds the write for one component issue without calling the API.
export function planComponentIssue({report, existingIssue, run, repoUrl}) {
  const summary = summarizeAudit(report.audit, report.grade)
  const {body, state} = renderComponentBody({report, summary, run, repoUrl})
  const previous = existingIssue ? readIssueState(existingIssue) : null
  const isRetry = previous?.runUrl && previous.runUrl === run.url
  return {
    title: componentIssueStrategy.title(report.audit.component),
    body,
    state,
    issueState: summary.done ? 'closed' : 'open',
    comment: previous && !isRetry ? renderHistoryComment(previous, repoUrl) : null,
  }
}

function issueRef(issue) {
  if (typeof issue.number === 'number') return `#${issue.number}`
  return 'new'
}

export function renderTrackingBody({componentIssues, run, repoUrl}) {
  const rows = componentIssues
    .map(issue => ({issue, state: readIssueState(issue)}))
    .filter(({state}) => state?.component)
    .sort((a, b) => a.state.component.localeCompare(b.state.component))
  const open = rows.filter(({issue}) => issue.state !== 'closed').length
  const links = createLinks(run.docsRef, repoUrl)
  const lines = [
    trackingMarker,
    `Component API health for Primer React, checked against [ADR-026](${links.adr}) with the [component API rubric](${links.rubric}). Each component has one sub-issue. A scorecard run updates that sub-issue and this table.`,
    '',
    `**Components:** ${rows.length} · **Open:** ${open} · **Done:** ${rows.length - open}`,
    '',
    'Optional counts candidate-check gaps. They do not change the score or keep an issue open.',
    '',
    '| Component | Score | Evidence | To fix | Needs evidence | Optional | Issue |',
    '| :-- | :-- | :-- | --: | --: | --: | :-- |',
  ]
  for (const {issue, state} of rows) {
    const issueText = issue.state === 'closed' ? `${issueRef(issue)} (done)` : issueRef(issue)
    lines.push(
      `| ${markdownText(state.component)} | ${markdownText(state.score)} | ${capitalize(state.status)} | ${Number(state.toFix) || 0} | ${Number(state.needsEvidence) || 0} | ${Number(state.optional) || 0} | ${issueText} |`,
    )
  }
  if (rows.length === 0) lines.push('| No components graded yet | | | | | | |')
  lines.push('', `Last updated by ${runLabel(run.url)}.`)
  return lines.join('\n')
}

function findOneByMarker(issues, marker, description) {
  const matches = issues.filter(issue => !issue.pull_request && issue.body?.includes(marker))
  assert(matches.length <= 1, `Multiple ${description} issues use the same marker`)
  return matches[0]
}

function isComponentIssue(issue) {
  return issue.body?.includes(`<!-- ${markerPrefix}:component:`)
}

async function ensureLabel(api) {
  if (await api.getLabel(managedLabel)) return
  await api.createLabel({
    name: managedLabel,
    color: '1d76db',
    description: 'Component API health tracking',
  })
}

export async function syncComponentHealth({reports, api, run, repoUrl}) {
  assert(Array.isArray(reports) && reports.length > 0, 'At least one validated report is required')
  for (const report of reports) calculateAudit(report.audit)

  await ensureLabel(api)
  const issues = await api.listManagedIssues()
  const results = []

  for (const report of reports) {
    const marker = componentIssueStrategy.marker(report.slug)
    const existing = findOneByMarker(issues, marker, `${report.audit.component} component`)
    const plan = planComponentIssue({report, existingIssue: existing, run, repoUrl})

    let issue = existing
    if (issue) {
      if (plan.comment) await api.addComment(issue.number, plan.comment)
      const update = {title: plan.title, body: plan.body, state: plan.issueState}
      if (plan.issueState === 'closed') update.state_reason = 'completed'
      issue = {...issue, ...(await api.updateIssue(issue.number, update))}
    } else {
      issue = await api.createIssue({title: plan.title, body: plan.body, labels: [managedLabel]})
      if (plan.issueState === 'closed') {
        issue = {...issue, ...(await api.updateIssue(issue.number, {state: 'closed', state_reason: 'completed'}))}
      }
    }
    issue = {...issue, body: plan.body, state: plan.issueState}

    let artifactError = null
    try {
      await upsertArtifacts(api, issue.number, componentArtifacts(report, run))
    } catch (error) {
      artifactError = error instanceof Error ? error.message : String(error)
    }

    const index = issues.findIndex(item => item.number === issue.number)
    if (index >= 0) issues[index] = issue
    else issues.push(issue)
    results.push({component: report.audit.component, issue, plan, artifactError})
  }

  const trackingBody = renderTrackingBody({componentIssues: issues.filter(isComponentIssue), run, repoUrl})
  const existingTracking = findOneByMarker(issues, trackingMarker, 'tracking')
  const trackingIssue = existingTracking
    ? {
        ...existingTracking,
        ...(await api.updateIssue(existingTracking.number, {title: trackingTitle, body: trackingBody})),
      }
    : await api.createIssue({title: trackingTitle, body: trackingBody, labels: [managedLabel]})

  const linked = new Set(await api.listSubIssueIds(trackingIssue.number))
  for (const {issue} of results) {
    if (linked.has(issue.id)) continue
    await api.addSubIssue(trackingIssue.number, issue.id)
    linked.add(issue.id)
  }

  return {trackingIssue, results}
}

export function createGitHubApi({apiUrl, repository, token, fetchImpl = fetch}) {
  assert(typeof token === 'string' && token.length > 0, 'GitHub token is required')
  assert(typeof apiUrl === 'string' && /^https?:\/\/[^/]+/i.test(apiUrl), 'GITHUB_API_URL must be an HTTP(S) URL')
  assert(/^[^/]+\/[^/]+$/.test(repository), 'GITHUB_REPOSITORY must be owner/name')
  const root = `${apiUrl.replace(/\/$/, '')}/repos/${repository}`

  async function request(method, endpoint, body, {allowNotFound = false, apiVersion = '2022-11-28'} = {}) {
    const response = await fetchImpl(`${root}${endpoint}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': apiVersion,
      },
      ...(body === undefined ? {} : {body: JSON.stringify(body)}),
    })
    const text = await response.text()
    if (allowNotFound && response.status === 404) return null
    if (!response.ok) {
      let detail
      try {
        detail = JSON.parse(text).message ?? ''
      } catch {
        detail = ''
      }
      throw new Error(`${method} ${endpoint} failed (${response.status})${detail ? `: ${detail}` : ''}`)
    }
    if (!text) return null
    return JSON.parse(text)
  }

  async function listPages(endpoint) {
    const items = []
    for (let page = 1; page <= 1000; page += 1) {
      const separator = endpoint.includes('?') ? '&' : '?'
      const pageItems = await request('GET', `${endpoint}${separator}per_page=100&page=${page}`)
      assert(Array.isArray(pageItems), `Expected a list response from ${endpoint}`)
      items.push(...pageItems)
      if (pageItems.length < 100) return items
    }
    throw new Error(`Pagination limit reached for ${endpoint}`)
  }

  return {
    getLabel(name) {
      return request('GET', `/labels/${encodeURIComponent(name)}`, undefined, {allowNotFound: true})
    },
    async createLabel(label) {
      try {
        await request('POST', '/labels', label)
      } catch (error) {
        const racedCreation = await request('GET', `/labels/${encodeURIComponent(label.name)}`, undefined, {
          allowNotFound: true,
        })
        if (!racedCreation) throw error
      }
    },
    async listManagedIssues() {
      const endpoint = `/issues?state=all&labels=${encodeURIComponent(managedLabel)}`
      return (await listPages(endpoint)).filter(issue => !issue.pull_request)
    },
    async listSubIssueIds(parentNumber) {
      return (await listPages(`/issues/${parentNumber}/sub_issues`)).map(issue => issue.id)
    },
    createIssue(issue) {
      return request('POST', '/issues', issue)
    },
    updateIssue(issueNumber, issue) {
      return request('PATCH', `/issues/${issueNumber}`, issue)
    },
    addComment(issueNumber, body) {
      return request('POST', `/issues/${issueNumber}/comments`, {body})
    },
    addSubIssue(parentNumber, subIssueId) {
      return request('POST', `/issues/${parentNumber}/sub_issues`, {sub_issue_id: subIssueId})
    },
    // The artifact list response has no Link header, so read pages until a short page.
    async listIssueArtifacts(issueNumber) {
      const items = []
      for (let page = 1; page <= 100; page += 1) {
        const pageItems = await request(
          'GET',
          `/issues/${issueNumber}/artifacts?per_page=100&page=${page}`,
          undefined,
          {apiVersion: issueArtifactsApiVersion},
        )
        assert(Array.isArray(pageItems), 'Expected a list of issue artifacts')
        items.push(...pageItems)
        if (pageItems.length < 100) return items
      }
      throw new Error(`Pagination limit reached for issue ${issueNumber} artifacts`)
    },
    createIssueArtifact(issueNumber, artifact) {
      return request('POST', `/issues/${issueNumber}/artifacts`, artifact, {apiVersion: issueArtifactsApiVersion})
    },
    updateIssueArtifact(issueNumber, artifactNumber, artifact) {
      return request('PATCH', `/issues/${issueNumber}/artifacts/${artifactNumber}`, artifact, {
        apiVersion: issueArtifactsApiVersion,
      })
    },
  }
}

// Reads through `readApi` when one is given and records every write instead of sending it.
export function createDryRunApi(readApi = null) {
  const operations = []
  let nextIssue = 1
  return {
    operations,
    async getLabel(name) {
      return readApi ? readApi.getLabel(name) : null
    },
    async createLabel(label) {
      operations.push({type: 'create-label', label})
    },
    async listManagedIssues() {
      return readApi ? readApi.listManagedIssues() : []
    },
    async listSubIssueIds(parentNumber) {
      return readApi && typeof parentNumber === 'number' ? readApi.listSubIssueIds(parentNumber) : []
    },
    async createIssue(issue) {
      const ref = `new-${nextIssue++}`
      operations.push({type: 'create-issue', ref, ...issue})
      return {...issue, id: ref, number: ref, state: 'open', html_url: null}
    },
    async updateIssue(number, update) {
      operations.push({type: 'update-issue', number, ...update})
      return {number, ...update}
    },
    async addComment(number, body) {
      operations.push({type: 'add-comment', number, body})
    },
    async addSubIssue(parentNumber, subIssueId) {
      operations.push({type: 'add-sub-issue', parentNumber, subIssueId})
    },
    async listIssueArtifacts(issueNumber) {
      return readApi && typeof issueNumber === 'number' ? readApi.listIssueArtifacts(issueNumber) : []
    },
    async createIssueArtifact(number, artifact) {
      operations.push({type: 'create-artifact', number, artifact})
    },
    async updateIssueArtifact(number, artifactNumber, artifact) {
      operations.push({type: 'update-artifact', number, artifactNumber, artifact})
    },
  }
}

function operationHeading(operation, issueTitles) {
  const ref = typeof operation.number === 'number' ? `#${operation.number}` : (operation.number ?? operation.ref)
  switch (operation.type) {
    case 'create-label':
      return `Create label \`${operation.label.name}\``
    case 'create-issue':
      return `Create issue ${operation.ref}: ${operation.title}`
    case 'update-issue': {
      const state = operation.state === 'closed' ? ' and close it' : operation.state === 'open' ? ' (open)' : ''
      return `Update issue ${ref}: ${operation.title ?? issueTitles.get(String(operation.number)) ?? ''}${state}`
    }
    case 'add-comment':
      return `Comment on issue ${ref}`
    case 'create-artifact':
      return `Attach artifact "${operation.artifact.name}" to issue ${ref}`
    case 'update-artifact':
      return `Replace artifact "${operation.artifact.name}" on issue ${ref}`
    case 'add-sub-issue':
      return `Link issue ${issueTitles.get(String(operation.subIssueId)) ?? operation.subIssueId} as a sub-issue of ${typeof operation.parentNumber === 'number' ? `#${operation.parentNumber}` : operation.parentNumber}`
    default:
      return operation.type
  }
}

export function renderDryRunPlan(operations, {errors = []} = {}) {
  const issueTitles = new Map()
  for (const operation of operations) {
    if (operation.type === 'create-issue') issueTitles.set(operation.ref, operation.title)
    if (operation.type === 'update-issue' && operation.title) issueTitles.set(String(operation.number), operation.title)
  }
  const lines = [
    '# Component API health sync: dry run',
    '',
    `No issues were changed. ${operations.length} planned ${operations.length === 1 ? 'operation' : 'operations'}.`,
    '',
  ]
  for (const error of errors) lines.push(`- Skipped: ${error}`)
  if (errors.length > 0) lines.push('')
  for (const [index, operation] of operations.entries()) {
    lines.push(`## ${index + 1}. ${operationHeading(operation, issueTitles)}`, '')
    if (operation.labels) lines.push(`Labels: ${operation.labels.join(', ')}`, '')
    if (operation.body) lines.push('~~~~markdown', operation.body, '~~~~', '')
    if (operation.artifact) {
      const {body} = operation.artifact
      lines.push(operation.artifact.type === 'link' ? body : `${body.length.toLocaleString('en-US')} characters`, '')
    }
  }
  return lines.join('\n')
}

async function readAllowedComponents(componentsFile) {
  if (!componentsFile) return null
  const data = JSON.parse(await readFile(componentsFile, 'utf8'))
  assert(Array.isArray(data?.components), `${componentsFile} must contain a components array`)
  return new Set(data.components.map(componentSlug))
}

// Rejects reports the run did not ask for or that audit a different commit than the one checked out.
export function checkReportScope(report, {allowedSlugs = null, sourceSha = null} = {}) {
  assert(
    !allowedSlugs || allowedSlugs.has(report.slug),
    `${report.audit.component} was not in the requested component list`,
  )
  assert(
    !sourceSha || report.audit.sourceSha.toLowerCase() === sourceSha.toLowerCase(),
    `${report.audit.component} audits ${report.audit.sourceSha}, expected ${sourceSha}`,
  )
}

function citedLines(line) {
  const match = String(line).match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
  return match ? [Number(match[1]), Number(match[2] ?? match[1])] : null
}

// Checks that every cited file exists under `repoRoot` and every cited line is inside it. Run it only
// against a checkout of the audited commit.
export async function verifyCitations(report, repoRoot, readText = file => readFile(file, 'utf8')) {
  const findings = [
    ...report.audit.findings,
    ...report.audit.candidateFindings,
    ...(report.audit.contractFindings ?? []),
  ]
  const root = path.resolve(repoRoot)
  const lineCounts = new Map()
  for (const finding of findings) {
    for (const citation of finding.citations) {
      const file = path.resolve(root, citation.path)
      assert(file.startsWith(`${root}${path.sep}`), `${finding.id} cites a path outside the repository`)
      if (!lineCounts.has(file)) {
        const text = await readText(file).catch(() => null)
        lineCounts.set(file, text === null ? null : text.split('\n').length)
      }
      const count = lineCounts.get(file)
      assert(count !== null, `${finding.id} cites a missing file: ${citation.path}`)
      const lines = citedLines(citation.line)
      assert(lines, `${finding.id} cites a line that is not a number or range: ${citation.line}`)
      assert(
        lines[0] >= 1 && lines[0] <= lines[1] && lines[1] <= count,
        `${finding.id} cites ${citation.path}:${citation.line}, which has ${count} lines`,
      )
    }
  }
}

// Compares an audit with a rerun of the deterministic check script. Only definite script results
// are compared. Rows the script leaves NOT MEASURED or UNRESOLVED are for the grader to settle.
export function crossCheckDeterministic(report, deterministic) {
  const rows = new Map([...report.audit.checks, ...report.audit.candidateChecks].map(row => [row.id, row]))
  const mismatches = []
  for (const expected of deterministic.checks ?? []) {
    if (expected.verdict === 'NOT MEASURED' || expected.verdict === 'UNRESOLVED') continue
    const actual = rows.get(expected.id)
    if (!actual) continue
    if (actual.verdict !== expected.verdict) {
      mismatches.push(`${expected.id} is ${actual.verdict} in the audit and ${expected.verdict} in the check script`)
    }
  }
  assert(mismatches.length === 0, `${report.audit.component}: ${mismatches.join('; ')}`)
}

async function loadCheckScript(checkScript) {
  if (!checkScript) return null
  const module = await import(pathToFileURL(path.resolve(checkScript)).href).catch(() => null)
  if (typeof module?.runChecks !== 'function') {
    console.warn(`Skipping deterministic cross-check: ${checkScript} does not export runChecks`)
    return null
  }
  return module.runChecks
}

async function loadReports({
  input,
  audit,
  scorecard,
  'components-file': componentsFile,
  'source-sha': sourceSha,
  'repo-root': repoRoot,
  'check-script': checkScript,
}) {
  const allowedSlugs = await readAllowedComponents(componentsFile)
  const runChecks = await loadCheckScript(checkScript)
  const sources = []
  if (input) {
    const entries = (await readdir(input)).filter(name => name.endsWith('.audit.json')).sort()
    assert(entries.length > 0, `No *.audit.json files found in ${input}`)
    for (const name of entries) {
      const base = name.slice(0, -'.audit.json'.length)
      const scorecardPath = path.join(input, `${base}.scorecard.md`)
      const checksPath = path.join(input, `${base}.checks.json`)
      sources.push({
        label: name,
        auditJson: await readFile(path.join(input, name), 'utf8'),
        scorecardMarkdown: await readFile(scorecardPath, 'utf8').catch(() => null),
        checkOutput: await readFile(checksPath, 'utf8')
          .then(text => JSON.parse(text))
          .catch(() => null),
      })
    }
  } else if (audit) {
    sources.push({
      label: audit,
      auditJson: await readFile(audit, 'utf8'),
      scorecardMarkdown: scorecard ? await readFile(scorecard, 'utf8') : null,
    })
  } else {
    sources.push({
      label: 'COMPONENT_API_AUDIT_JSON',
      auditJson: process.env.COMPONENT_API_AUDIT_JSON,
      scorecardMarkdown: process.env.COMPONENT_API_SCORECARD_MARKDOWN,
    })
  }

  const reports = []
  const errors = []
  const slugs = new Set()
  for (const source of sources) {
    try {
      const report = validateReportInput(source)
      checkReportScope(report, {allowedSlugs, sourceSha})
      if (repoRoot) await verifyCitations(report, repoRoot)
      // Prefer the sync job's own rerun of the check script over the agent-side file.
      report.checkOutput = source.checkOutput ?? null
      if (runChecks) {
        const rerun = runChecks({component: report.audit.component, repoRoot: repoRoot ?? '.'})
        crossCheckDeterministic(report, rerun)
        report.checkOutput = rerun
      }
      assert(!slugs.has(report.slug), `${report.audit.component} appears more than once`)
      slugs.add(report.slug)
      reports.push(report)
    } catch (error) {
      errors.push(`${source.label}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return {reports, errors}
}

async function writeArtifacts(reports, outputDirectory) {
  await mkdir(outputDirectory, {recursive: true})
  for (const report of reports) {
    const files = [
      [`${report.slug}-audit.json`, `${JSON.stringify(report.auditPayload, null, 2)}\n`],
      [`${report.slug}-calculation.json`, `${JSON.stringify(report.grade, null, 2)}\n`],
    ]
    if (report.scorecardMarkdown) files.push([`${report.slug}-scorecard.md`, report.scorecardMarkdown])
    await Promise.all(
      files.map(([name, content]) => writeFile(path.join(outputDirectory, name), content, {mode: 0o600})),
    )
  }
}

function localHeadSha() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim()
  } catch {
    return 'main'
  }
}

function runContext(env) {
  const serverUrl = env.GITHUB_SERVER_URL || 'https://github.com'
  const repository = env.GITHUB_REPOSITORY || 'primer/react'
  return {
    repository,
    repoUrl: `${serverUrl}/${repository}`,
    run: {
      url: env.GITHUB_RUN_ID ? `${serverUrl}/${repository}/actions/runs/${env.GITHUB_RUN_ID}` : null,
      docsRef: env.GITHUB_SHA || localHeadSha(),
    },
  }
}

// The issue summary is still correct when artifacts fail, and the run artifacts keep the details, so
// report the failure without failing the job.
function warnArtifactErrors(results) {
  for (const {component, artifactError} of results) {
    if (artifactError) console.log(`::warning::${component}: issue artifacts were not attached: ${artifactError}`)
  }
}

const usage = `Usage:
  node script/component-api-grade-report.mjs validate [--input <dir> | --audit <file> [--scorecard <file>]] [--out <dir>]
  node script/component-api-grade-report.mjs sync [--input <dir> | --audit <file> [--scorecard <file>]] [--apply] [--plan-out <file>]

Options for both commands:
  --components-file <file>  Only accept audits for the components in this {"components": [...]} file
  --source-sha <sha>        Only accept audits of this commit
  --repo-root <dir>         Check that cited files and lines exist in this checkout of the audited commit
  --check-script <file>     Rerun this deterministic check script and reject audits that disagree with it

Without --input or --audit, reads COMPONENT_API_AUDIT_JSON and COMPONENT_API_SCORECARD_MARKDOWN.
sync is a dry run unless --apply is set. A dry run reads existing issues when GITHUB_TOKEN is set.`

async function main(argv, env) {
  const {values, positionals} = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      input: {type: 'string'},
      audit: {type: 'string'},
      scorecard: {type: 'string'},
      out: {type: 'string'},
      'plan-out': {type: 'string'},
      'components-file': {type: 'string'},
      'source-sha': {type: 'string'},
      'repo-root': {type: 'string'},
      'check-script': {type: 'string'},
      apply: {type: 'boolean', default: false},
    },
  })
  const [command] = positionals
  assert(['validate', 'sync'].includes(command) && positionals.length === 1, usage)

  const {reports, errors} = await loadReports(values)
  for (const error of errors) console.error(`Invalid report: ${error}`)

  if (command === 'validate') {
    assert(reports.length > 0, 'No valid reports')
    const out = values.out ?? path.join(env.RUNNER_TEMP ?? '.', 'component-api-grade-report')
    await writeArtifacts(reports, out)
    console.log(`Validated ${reports.length} report(s): ${reports.map(report => report.audit.component).join(', ')}`)
    return errors.length === 0 ? 0 : 1
  }

  assert(reports.length > 0, 'No valid reports to sync')
  const {repository, repoUrl, run} = runContext(env)
  const readApi = env.GITHUB_TOKEN
    ? createGitHubApi({apiUrl: env.GITHUB_API_URL || 'https://api.github.com', repository, token: env.GITHUB_TOKEN})
    : null

  if (values.apply) {
    assert(env.GITHUB_ACTIONS === 'true', '--apply only runs in GitHub Actions')
    assert(readApi, 'GITHUB_TOKEN is required with --apply')
    const {trackingIssue, results} = await syncComponentHealth({reports, api: readApi, run, repoUrl})
    warnArtifactErrors(results)
    console.log(`Updated ${results.length} component issue(s) under #${trackingIssue.number}`)
    return errors.length === 0 ? 0 : 1
  }

  const dryRunApi = createDryRunApi(readApi)
  const {results} = await syncComponentHealth({reports, api: dryRunApi, run, repoUrl})
  warnArtifactErrors(results)
  const plan = renderDryRunPlan(dryRunApi.operations, {errors})
  if (values['plan-out']) await writeFile(values['plan-out'], `${plan}\n`)
  if (env.GITHUB_STEP_SUMMARY) await writeFile(env.GITHUB_STEP_SUMMARY, `${plan}\n`, {flag: 'a'})
  console.log(plan)
  return errors.length === 0 ? 0 : 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    process.exitCode = await main(process.argv.slice(2), process.env)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
