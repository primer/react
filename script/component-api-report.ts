// The one renderer for component API grades: the scorecard (report.md) and the nightly job summary. Also loads and verifies audits. Nothing here calls the GitHub API.
// CLI: node script/component-api-report.ts <audit.json> [rubric-sha] prints the scorecard.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {
  assert,
  calculateAudit,
  checks,
  catalogUrl,
  checkReferences,
  documentUrl,
  rubricAnchors,
  rubricPath,
  rubricUrl,
  rubricVersion,
  severities,
} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import type {
  Audit,
  Citation,
  Classification,
  Finding,
  Grade,
  Severity,
  Verdict,
} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

export interface Report {
  audit: Audit
  auditPayload: unknown
  grade: Grade
  slug: string
  corrected?: Array<string>
}

export interface FindingItem {
  checkIds: Array<string>
  finding: Finding
  evidence: string
}

export interface Naming {
  partNames: number
  singleUse: number
  docsMismatches?: number
  propDifferences?: number
  positionalCallbacks?: number
  positionalCallbacksBefore?: number | null
}

export interface ResultFinding {
  key: string
  checkIds: Array<string>
  severity: Severity | null
  title: string | null
}

export interface GradeSummary {
  sourceSha: string
  score: string
  status: Grade['status']
  toFix: Array<ResultFinding>
  needsEvidence?: Array<string>
}

export type GradeChange = {
  added: Array<ResultFinding>
  resolved: Array<ResultFinding>
  checks?: Array<string>
} & (
  | {kind: 'new'}
  | {
      kind: 'regraded'
      scoreBefore: string
      scoreAfter: string
      statusBefore: Grade['status']
      statusAfter: Grade['status']
    }
)

export type Decision = 'unchanged' | 'grade' | 'queued'

interface SummaryEntry {
  name: string
  decision: Decision
  previous?: {meta: GradeSummary; artifactUrl: string}
  reason?: string | null
}

export type SummaryResult =
  | {
      name: string
      meta: GradeSummary
      change: GradeChange
      addedItems: ReadonlyArray<FindingItem>
      corrected?: ReadonlyArray<string>
      artifactUrl?: string | null
      reportMarkdown?: string
      slot?: number
      error?: never
    }
  | {
      name: string
      error: string
      meta?: never
      slot?: never
    }

export interface ReportRun {
  sha?: string | null
  url?: string | null
}

interface SummaryRun extends ReportRun {
  pr?: number
  repoUrl: string
}

interface CitationContext {
  repoUrl: string
  sourceSha: string
}

interface FindingContext extends CitationContext {
  links?: ReturnType<typeof createLinks>
}

interface DeterministicRow {
  id: string
  verdict: Verdict
  evidence: string
  reason?: string
}

interface DeterministicChecks {
  directory: string
  checks?: ReadonlyArray<DeterministicRow>
}

const maxInputLength = 60_000
const maxEvidenceLength = 160

export function componentSlug(component: unknown) {
  // Letters, digits, spaces, periods and hyphens, up to 80 characters.
  assert(
    typeof component === 'string' && /^[A-Za-z0-9][A-Za-z0-9 .-]{0,79}$/.test(component.trim()),
    'Component name must contain only letters, numbers, spaces, periods, and hyphens',
  )
  const normalized = component.trim().replace(/\s+/g, ' ')
  // Runs of anything other than lowercase letters and digits become one hyphen.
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
function oneLine(value: unknown) {
  return String(value ?? '')
    .replace(/[^\P{Cc}\t\n\r]/gu, ' ')
    .replace(/\s*\r?\n\s*/g, ' ')
}

function escapeMarkdown(text: string) {
  return text
    .replace(/([\\`*_[\]<>|~])/g, '\\$1')
    .replace(/@/g, '@\u200b')
    .replace(/#(?=\d)/g, '#\u200b')
}

export function markdownText(value: unknown) {
  return escapeMarkdown(oneLine(value)).trim()
}

// Like markdownText, but keeps `code` spans so identifiers render as code. GitHub renders code span
// content literally, so mentions, issue links, and HTML inside a span stay inert.
export function proseText(value: unknown) {
  const text = oneLine(value)
  let result = ''
  let last = 0
  for (const match of text.matchAll(/`([^`]+)`/g)) {
    result += `${escapeMarkdown(text.slice(last, match.index))}\`${match[1]}\``
    last = match.index + match[0].length
  }
  return `${result}${escapeMarkdown(text.slice(last))}`.trim()
}

function sentence(value: unknown) {
  const text = proseText(value)
  return text && !/[.!?]$/.test(text) ? `${text}.` : text
}

function truncate(value: unknown, length: number) {
  const text = String(value ?? '')
  return text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`
}

function inlineCode(value: unknown) {
  return `\`${String(value).replace(/`/g, "'")}\``
}

export function capitalize(value: unknown) {
  const text = String(value ?? '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function link(text: string, url?: string | null) {
  return url ? `[${text}](${url})` : text
}

// `77.9/100 (C)`, plus the unmeasured and unresolved counts when the grade is partial.
export function scoreText(grade: Grade) {
  if (grade.score === null) return 'Unknown'
  const open = [
    grade.notMeasured ? `${grade.notMeasured} not measured` : '',
    grade.unresolved ? `${grade.unresolved} unresolved` : '',
  ].filter(Boolean)
  return [`${grade.score.toFixed(1)}/100 (${grade.grade})`, ...open].join(' · ')
}

function runLabel(runUrl?: string | null) {
  if (!runUrl) return 'local run'
  return `[run ${runUrl.match(/\/runs\/(\d+)/)?.[1] ?? 'link'}](${runUrl})`
}

// Links into the rubric and check catalog at one commit. Without a full commit SHA, labels render as plain text.
export function createLinks(rubricSha?: string | null, repoUrl = 'https://github.com/primer/react') {
  const pinned = rubricSha && /^[0-9a-f]{40}$/.test(rubricSha)
  const references = pinned ? checkReferences(rubricSha) : {}
  const anchor = (id: string) => {
    return pinned && id ? rubricUrl(rubricSha, id) : null
  }
  return {
    check(id: string) {
      return references[id] ?? null
    },
    severity(severity: Severity) {
      return anchor(rubricAnchors.severities[severity])
    },
    classification(name: Classification | 'CANDIDATE') {
      return anchor(rubricAnchors.classifications[name])
    },
    section(id: number) {
      return pinned && id ? catalogUrl(rubricSha, id) : null
    },
    rubric: `${repoUrl}/blob/${pinned ? rubricSha : 'main'}/${rubricPath}`,
    adr: documentUrl('ADR-026'),
  }
}

function checkLabel(id: string, links?: FindingContext['links']) {
  return `**${link(inlineCode(oneLine(id)), links?.check(id)?.url)}**`
}

function citationLink(citation: Citation, {repoUrl, sourceSha}: CitationContext) {
  const {path: filePath, line} = citation
  const label = inlineCode(`${filePath.replace(/^packages\/react\/src\//, '')}:${line}`)
  // Plain relative paths only.
  if (!/^[\w./@+-]+$/.test(filePath) || filePath.split('/').includes('..')) return label
  const lines = citedLines(line)
  if (!lines) return `[${label}](${repoUrl}/tree/${sourceSha}/${filePath})`
  const plain = /\.mdx?$/.test(filePath) ? '?plain=1' : ''
  const anchor = `#L${lines[0]}${lines[1] !== lines[0] ? `-L${lines[1]}` : ''}`
  return `[${label}](${repoUrl}/blob/${sourceSha}/${filePath}${plain}${anchor})`
}

// `12` or `12-20`.
function citedLines(line: string): [number, number] | null {
  const match = String(line).match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
  return match ? [Number(match[1]), Number(match.at(2) ?? match[1])] : null
}

// Parses one agent audit and grades it. Accepts a bare audit or `{audits: [audit]}`.
export function loadReport(auditJson: unknown): Report {
  assert(typeof auditJson === 'string' && auditJson.trim().length > 0, 'Audit JSON is required')
  assert(auditJson.length <= maxInputLength, 'Audit JSON must be at most 60,000 characters')
  let auditPayload: unknown
  try {
    auditPayload = JSON.parse(auditJson)
  } catch {
    throw new Error('Audit JSON is invalid')
  }
  let audit = auditPayload
  if (
    auditPayload &&
    typeof auditPayload === 'object' &&
    'audits' in auditPayload &&
    Array.isArray(auditPayload.audits)
  ) {
    assert(auditPayload.audits.length === 1, 'Audit data must contain exactly one component audit')
    audit = auditPayload.audits[0]
    if ('auditedSourceSha' in auditPayload && auditPayload.auditedSourceSha !== undefined) {
      const sourceSha = audit && typeof audit === 'object' && 'sourceSha' in audit ? audit.sourceSha : undefined
      assert(auditPayload.auditedSourceSha === sourceSha, 'Audit data source SHA must match its component audit')
    }
  }
  const grade = calculateAudit(audit)
  // The calculator validates the audit before grading it.
  const validated = audit as Audit
  return {audit: validated, auditPayload, grade, slug: componentSlug(validated.component)}
}

export function checkSourceSha(report: Report, sourceSha: string) {
  assert(
    report.audit.sourceSha.toLowerCase() === sourceSha.toLowerCase(),
    `${report.audit.component} audits ${report.audit.sourceSha}, expected ${sourceSha}`,
  )
}

// Checks that every cited file exists under `repoRoot` and every cited line is inside it. Run it only
// against a checkout of the audited commit.
export async function verifyCitations(
  report: Report,
  repoRoot: string,
  readText: (file: string) => Promise<string> = file => {
    return readFile(file, 'utf8')
  },
) {
  const {audit} = report
  const findings = audit.findings
  const root = path.resolve(repoRoot)
  const lineCounts = new Map<string, number | 'directory' | null>()
  for (const finding of findings) {
    for (const citation of finding.citations) {
      const file = path.resolve(root, citation.path)
      assert(file.startsWith(`${root}${path.sep}`), `${finding.id} cites a path outside the repository`)
      if (!lineCounts.has(file)) {
        let count: number | 'directory' | null = null
        try {
          count = (await readText(file)).split('\n').length
        } catch (error) {
          if (error && typeof error === 'object' && 'code' in error && error.code === 'EISDIR') {
            count = 'directory'
          }
        }
        lineCounts.set(file, count)
      }
      const count = lineCounts.get(file)
      assert(count != null, `${finding.id} cites a missing file: ${citation.path}`)
      // A directory citation has no lines to check.
      if (count === 'directory') continue
      const lines = citedLines(citation.line)
      assert(lines, `${finding.id} cites a line that is not a number or range: ${citation.line}`)
      assert(
        lines[0] >= 1 && lines[0] <= lines[1] && lines[1] <= count,
        `${finding.id} cites ${citation.path}:${citation.line}, which has ${count} lines`,
      )
    }
  }
}

// Replaces audit rows that disagree with a definite check script result, then regrades. A script
// GAP the agent missed gets a finding that cites the component directory.
export function applyDeterministic(report: Report, deterministic: DeterministicChecks): Report {
  const audit = structuredClone(report.audit)
  const corrected = []
  for (const expected of deterministic.checks ?? []) {
    if (expected.verdict === 'NOT MEASURED' || expected.verdict === 'UNRESOLVED') {
      continue
    }
    const index = audit.checks.findIndex(row => row.id === expected.id)
    if (index === -1) {
      continue
    }
    const actual = audit.checks[index]
    if (actual.verdict === expected.verdict) {
      continue
    }
    corrected.push(`${expected.id} ${actual.verdict} → ${expected.verdict}`)
    const row = {
      id: expected.id,
      verdict: expected.verdict,
      evidence: expected.evidence,
      ...(expected.reason ? {reason: expected.reason} : {}),
    }
    if (expected.verdict === 'GAP') {
      const check = checks[expected.id]
      const findingId = `script-${expected.id}`
      audit.findings.push({
        id: findingId,
        checkId: expected.id,
        severity: check.severity,
        classification: 'ADR GAP',
        title: check.title,
        reachableUseCase: check.intent,
        observedGap: row.evidence,
        additiveFix: check.pass,
        citations: [{path: deterministic.directory, line: '1', sha: audit.sourceSha}],
      })
      audit.checks[index] = {...row, verdict: expected.verdict, findingId}
    } else {
      audit.checks[index] = {...row, verdict: expected.verdict}
    }
  }
  // A finding keeps an owning GAP row, or is dropped when none points at it.
  audit.findings = audit.findings.filter(finding => {
    const owner = audit.checks.find(row => row.verdict === 'GAP' && row.findingId === finding.id)
    if (owner) finding.checkId = owner.id
    return Boolean(owner)
  })
  if (corrected.length === 0) return report
  return {...loadReport(JSON.stringify(audit)), corrected}
}

// The lists people act on: scored findings to fix (by severity), candidate findings, and checks that
// still need evidence. One item per finding, listing every GAP check that points at it.
export function summarizeAudit(audit: Audit) {
  const items = new Map<string, FindingItem>()
  for (const row of audit.checks) {
    if (row.verdict !== 'GAP') continue
    let item = items.get(row.findingId)
    if (!item) {
      const finding = audit.findings.find(finding => finding.id === row.findingId)
      assert(finding, `No finding for ${row.id}: ${row.findingId}`)
      item = {checkIds: [], finding, evidence: row.evidence}
      items.set(row.findingId, item)
    }
    item.checkIds.push(row.id)
  }
  const all = [...items.values()].sort(
    (a, b) => severities.indexOf(a.finding.severity) - severities.indexOf(b.finding.severity),
  )
  // A finding is scored when any GAP check that points at it carries weight.
  const scored = (item: FindingItem) => {
    return item.checkIds.some(id => checks[id].weight > 0)
  }
  const toFix = all.filter(scored)
  const optional = all.filter(item => !scored(item))
  const needsEvidence = audit.checks
    .filter(row => row.verdict === 'NOT MEASURED' || row.verdict === 'UNRESOLVED')
    .map(row => ({checkId: row.id, verdict: row.verdict, reason: row.reason}))
  return {toFix, optional, needsEvidence, done: toFix.length === 0 && needsEvidence.length === 0}
}

// One finding with Gap, Rule, Evidence, and Fix lines. `context` holds repoUrl, sourceSha, and links.
export function findingLine(item: FindingItem, context: FindingContext, {checkbox = true} = {}) {
  const {finding} = item
  const {links} = context
  const checks = item.checkIds.map(id => checkLabel(id, links)).join(', ')
  const tags = [link(markdownText(finding.severity), links?.severity(finding.severity))]
  if (finding.classification === 'DEFECT') {
    tags.push(link('Defect', links?.classification('DEFECT')))
  }
  const evidence = finding.citations.length
    ? finding.citations.map(citation => citationLink(citation, context)).join(', ')
    : sentence(truncate(item.evidence, maxEvidenceLength))
  const lines = [
    `- ${checkbox ? '[ ] ' : ''}${[checks, ...tags].join(' · ')}`,
    `  - **Gap:** ${sentence(finding.title)}`,
  ]
  const reference = links?.check(item.checkIds[0])
  if (reference?.rule) lines.push(`  - **Rule:** ${link(proseText(reference.rule), reference.sources[0]?.url)}`)
  lines.push(`  - **Evidence:** ${evidence}`)
  if (finding.additiveFix) {
    lines.push(`  - **Fix:** ${sentence(finding.additiveFix)}`)
  }
  return lines.join('\n')
}

// The scorecard body, saved as report.md in the component's run artifact.
export function renderComponentBody({report, run, repoUrl}: {report: Report; run: ReportRun; repoUrl: string}) {
  const {audit, grade} = report
  const summary = summarizeAudit(audit)
  const links = createLinks(run.sha, repoUrl)
  const context = {repoUrl, sourceSha: audit.sourceSha, links}
  const source = `[${inlineCode(audit.sourceSha.slice(0, 7))}](${repoUrl}/commit/${audit.sourceSha})`
  const lines = [`**Score:** ${scoreText(grade)} · **Source:** ${source} · **Graded by:** ${runLabel(run.url)}`, '']
  if (summary.done) lines.push('Nothing left to fix.', '')

  lines.push(`### To fix (${summary.toFix.length})`, '')
  if (summary.toFix.length === 0) lines.push('None.')
  for (const item of summary.toFix) lines.push(findingLine(item, context))
  lines.push('')

  if (summary.needsEvidence.length > 0) {
    lines.push(`### Needs evidence (${summary.needsEvidence.length})`, '')
    for (const item of summary.needsEvidence) {
      const verdict = item.verdict === 'NOT MEASURED' ? 'not measured' : 'unresolved'
      lines.push(`- ${checkLabel(item.checkId, links)} ${verdict}: ${sentence(item.reason ?? 'No reason recorded')}`)
    }
    lines.push('')
  }

  if (summary.optional.length > 0) {
    lines.push(`### Optional (${summary.optional.length})`, '')
    lines.push(`${link('Candidate checks', links.classification('CANDIDATE'))}, not scored.`, '')
    for (const item of summary.optional) lines.push(findingLine(item, context))
    lines.push('')
  }

  lines.push('### Areas', '', '| Area | Score | Open findings |', '| :-- | :-- | --: |')
  for (const section of grade.sections) {
    lines.push(
      `| ${link(markdownText(section.name), links.section(section.id))} | ${section.score === null ? 'N/A' : `${section.score}%`} | ${section.findings} |`,
    )
  }
  lines.push('', '### Check results', '', '| Check | Verdict | Weight | Evidence |')
  lines.push('| :-- | :-- | --: | :-- |')
  for (const row of audit.checks) {
    const note = row.reason && !['PASS', 'GAP'].includes(row.verdict) ? `${row.reason}. ${row.evidence}` : row.evidence
    lines.push(
      `| ${checkLabel(row.id, links)} | ${row.verdict} | ${checks[row.id].weight} | ${proseText(truncate(note, 300))} |`,
    )
  }
  lines.push('', `Graded with the [component API rubric](${links.rubric}) and [ADR-026](${links.adr}).`)
  return {body: lines.join('\n'), summary}
}

function changeSince(now: number, before?: number | null) {
  if (typeof before !== 'number') return ''
  const delta = now - before
  return ` (${delta > 0 ? '+' : ''}${delta === 0 ? 'no change' : delta} since last run)`
}

export function namingLine(naming?: Naming | null) {
  if (!naming) return null
  const line = `**Naming:** ${naming.partNames} part names · ${naming.singleUse} used by one component`
  if (naming.docsMismatches === undefined) return line
  const docs = [`${naming.docsMismatches} parts`, `${naming.propDifferences ?? 0} props that differ from TypeScript`]
  const callbacks =
    naming.positionalCallbacks === undefined
      ? ''
      : `\n\n**Positional state callbacks:** ${naming.positionalCallbacks}${changeSince(naming.positionalCallbacks, naming.positionalCallbacksBefore)}`
  return `${line}\n\n**docs.json mismatches:** ${docs.join(' · ')}${callbacks}`
}

function changeText(change: GradeChange) {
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

function shortSha(sha?: string | null) {
  return sha ? `\`${String(sha).slice(0, 7)}\`` : 'unknown commit'
}

// The job summary: every component with its current result, then what changed this run.
export function renderSummary({
  entries,
  results,
  run,
  errors = [],
  naming,
}: {
  entries: ReadonlyArray<SummaryEntry>
  results: ReadonlyArray<SummaryResult>
  run: SummaryRun
  errors?: ReadonlyArray<string>
  naming?: Naming | null
}) {
  const links = createLinks(run.sha, run.repoUrl)
  const graded = results.filter(result => result.meta != null)
  const failed = results.filter(result => result.error)
  const count = (decision: Decision) => {
    return entries.filter(entry => entry.decision === decision).length
  }
  const lines = [
    '# Component API health',
    '',
    ...(run.pr
      ? [`${link(`PR #${run.pr}`, `${run.repoUrl}/pull/${run.pr}`)} compared with the latest grades from \`main\`.`, '']
      : []),
    `[Rubric](${links.rubric}) ${rubricVersion} at ${shortSha(run.sha)} · [ADR-026](${links.adr}) · Graded: ${graded.length} · Unchanged: ${count('unchanged')} · Queued: ${count('queued')}${failed.length > 0 ? ` · Failed: ${failed.length}` : ''}`,
    '',
    ...(graded.length < count('grade')
      ? [`> [!WARNING]`, `> Recorded ${graded.length} of ${count('grade')} planned grades.`, '']
      : []),
    ...(naming ? [namingLine(naming), ''] : []),
    ...(count('unchanged') > 0
      ? [
          'Unchanged grades come from the commit in the Artifact column. A component is regraded when its own directory or the grader changes. Changes to shared code it imports, such as hooks or other components, do not trigger a regrade, so run with `force` to refresh every grade.',
          '',
        ]
      : []),
    '| Component | Score | Change since last run | Artifact |',
    '| :-- | :-- | :-- | :-- |',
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
      if (result.change.checks?.length) change += ` · Checks: ${proseText(result.change.checks.join(', '))}`
      if (result.corrected?.length) change += ` · Script verdicts applied: ${proseText(result.corrected.join(', '))}`
      artifact = link('this run', result.artifactUrl)
    } else if (result?.error) {
      change = `Not graded, kept last result: ${proseText(result.error)}`
    } else if (entry.decision === 'unchanged') {
      change = 'Unchanged'
    } else {
      change = `Queued: ${entry.reason}`
    }
    lines.push(`| ${markdownText(entry.name)} | ${meta ? markdownText(meta.score) : '—'} | ${change} | ${artifact} |`)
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
        lines.push(`- ${item.checkIds.map(id => checkLabel(id, links)).join(', ')}: ${proseText(item.title ?? '')}`)
      }
      lines.push('')
    }
  }

  if (errors.length > 0) {
    lines.push('', '## Problems', '')
    for (const error of errors) lines.push(`- ${markdownText(error)}`)
  }

  const withReports = graded.flatMap(result => {
    return result.reportMarkdown ? [{result, reportMarkdown: result.reportMarkdown}] : []
  })
  if (withReports.length > 0) lines.push('', '## Reports')
  for (const {result, reportMarkdown} of withReports) {
    const body = reportMarkdown.trim().replace(/^(#{1,4}) /gm, '$1## ')
    lines.push(
      '',
      // Job summaries render Markdown; the name and score are plain text.
      // eslint-disable-next-line github/unescaped-html-literal
      `<details><summary>${markdownText(result.name)}: ${markdownText(result.meta.score)}</summary>`,
      '',
      body,
      '',
      '</details>',
    )
  }
  return lines.join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , auditPath, rubricSha = 'main'] = process.argv
  try {
    assert(auditPath, 'Usage: node script/component-api-report.ts <audit.json> [rubric-sha]')
    const report = loadReport(await readFile(auditPath, 'utf8'))
    const {body} = renderComponentBody({
      report,
      run: {sha: rubricSha},
      repoUrl: 'https://github.com/primer/react',
    })
    process.stdout.write(`# ${report.audit.component} API health\n\n${body}\n`)
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
