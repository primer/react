// The one renderer for component API grades: the scorecard (report.md), the dry-run issue preview
// and the nightly job summary. Also loads and verifies audits. Nothing here calls the GitHub API.
// CLI: node script/component-api-report.mjs <audit.json> [rubric-sha] prints the scorecard.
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

const maxInputLength = 60_000
const maxEvidenceLength = 160
export const trackingTitle = 'Component API health'

export function componentSlug(component) {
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
function oneLine(value) {
  return String(value ?? '')
    .replace(/[^\P{Cc}\t\n\r]/gu, ' ')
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
// content literally, so mentions, issue links, and HTML inside a span stay inert.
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

export function capitalize(value) {
  const text = String(value ?? '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function link(text, url) {
  return url ? `[${text}](${url})` : text
}

// `77.9/100 (C)`, plus the unmeasured and unresolved counts when the grade is partial.
export function scoreText(grade) {
  if (grade.score === null) return 'Unknown'
  const open = [
    grade.notMeasured ? `${grade.notMeasured} not measured` : '',
    grade.unresolved ? `${grade.unresolved} unresolved` : '',
  ].filter(Boolean)
  return [`${grade.score.toFixed(1)}/100 (${grade.grade})`, ...open].join(' · ')
}

function runLabel(runUrl) {
  if (!runUrl) return 'local run'
  return `[run ${runUrl.match(/\/runs\/(\d+)/)?.[1] ?? 'link'}](${runUrl})`
}

// Links into the rubric and check catalog at one commit. Without a full commit SHA, labels render as plain text.
export function createLinks(rubricSha, repoUrl = 'https://github.com/primer/react') {
  const pinned = /^[0-9a-f]{40}$/.test(rubricSha ?? '')
  const references = pinned ? checkReferences(rubricSha) : {}
  const anchor = id => (pinned && id ? rubricUrl(rubricSha, id) : null)
  return {
    check: id => references[id] ?? null,
    severity: severity => anchor(rubricAnchors.severities[severity]),
    classification: name => anchor(rubricAnchors.classifications[name]),
    section: id => (pinned && id ? catalogUrl(rubricSha, id) : null),
    rubric: `${repoUrl}/blob/${pinned ? rubricSha : 'main'}/${rubricPath}`,
    adr: documentUrl('ADR-026'),
  }
}

function checkLabel(id, links) {
  return `**${link(inlineCode(oneLine(id)), links?.check(id)?.url)}**`
}

function citationLink(citation, {repoUrl, sourceSha}) {
  const filePath = String(citation.path ?? '')
  const line = String(citation.line ?? '')
  const label = inlineCode(`${filePath.replace(/^packages\/react\/src\//, '')}:${line}`)
  // Plain relative paths only.
  if (!/^[\w./@+-]+$/.test(filePath) || filePath.split('/').includes('..')) return label
  const lines = citedLines(line)
  const plain = /\.mdx?$/.test(filePath) && lines ? '?plain=1' : ''
  const anchor = lines ? `#L${lines[0]}${lines[1] !== lines[0] ? `-L${lines[1]}` : ''}` : ''
  return `[${label}](${repoUrl}/blob/${sourceSha}/${filePath}${plain}${anchor})`
}

// `12` or `12-20`.
function citedLines(line) {
  const match = String(line).match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
  return match ? [Number(match[1]), Number(match[2] ?? match[1])] : null
}

// Parses one agent audit and grades it. Accepts a bare audit or `{audits: [audit]}`.
export function loadReport(auditJson) {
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
      assert(auditPayload.auditedSourceSha === audit?.sourceSha, 'Audit data source SHA must match its component audit')
    }
  }
  return {audit, auditPayload, grade: calculateAudit(audit), slug: componentSlug(audit.component)}
}

export function checkSourceSha(report, sourceSha) {
  assert(
    report.audit.sourceSha.toLowerCase() === sourceSha.toLowerCase(),
    `${report.audit.component} audits ${report.audit.sourceSha}, expected ${sourceSha}`,
  )
}

// Checks that every cited file exists under `repoRoot` and every cited line is inside it. Run it only
// against a checkout of the audited commit.
export async function verifyCitations(report, repoRoot, readText = file => readFile(file, 'utf8')) {
  const {audit} = report
  const findings = audit.findings
  const root = path.resolve(repoRoot)
  const lineCounts = new Map()
  for (const finding of findings) {
    for (const citation of finding.citations) {
      const file = path.resolve(root, citation.path)
      assert(file.startsWith(`${root}${path.sep}`), `${finding.id} cites a path outside the repository`)
      if (!lineCounts.has(file)) {
        let text
        try {
          text = await readText(file)
        } catch {
          text = null
        }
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

// Compares an audit with a rerun of the check script. Only definite script results are compared.
export function crossCheckDeterministic(report, deterministic) {
  const rows = new Map(report.audit.checks.map(row => [row.id, row]))
  const mismatches = []
  for (const expected of deterministic.checks ?? []) {
    if (expected.verdict === 'NOT MEASURED' || expected.verdict === 'UNRESOLVED') continue
    const actual = rows.get(expected.id)
    if (actual && actual.verdict !== expected.verdict) {
      mismatches.push(`${expected.id} is ${actual.verdict} in the audit and ${expected.verdict} in the check script`)
    }
  }
  assert(mismatches.length === 0, `${report.audit.component}: ${mismatches.join('; ')}`)
}

// The lists people act on: scored findings to fix (by severity), candidate findings, and checks that
// still need evidence. One item per finding, listing every GAP check that points at it.
export function summarizeAudit(audit) {
  const items = new Map()
  for (const row of audit.checks) {
    if (row.verdict !== 'GAP') continue
    const item = items.get(row.findingId) ?? {
      checkIds: [],
      finding: audit.findings.find(finding => finding.id === row.findingId),
      evidence: row.evidence,
    }
    item.checkIds.push(row.id)
    items.set(row.findingId, item)
  }
  const all = [...items.values()].sort(
    (a, b) => severities.indexOf(a.finding.severity) - severities.indexOf(b.finding.severity),
  )
  const toFix = all.filter(item => checks[item.finding.checkId].weight > 0)
  const optional = all.filter(item => checks[item.finding.checkId].weight === 0)
  const needsEvidence = audit.checks
    .filter(row => row.verdict === 'NOT MEASURED' || row.verdict === 'UNRESOLVED')
    .map(row => ({checkId: row.id, verdict: row.verdict, reason: row.reason}))
  return {toFix, optional, needsEvidence, done: toFix.length === 0 && needsEvidence.length === 0}
}

// One finding with Gap, Rule, Evidence, and Fix lines. `context` holds repoUrl, sourceSha, and links.
export function findingLine(item, context, {checkbox = true} = {}) {
  const {finding} = item
  const {links} = context
  const checks = item.checkIds.map(id => checkLabel(id, links)).join(', ')
  const tags = []
  if (finding?.severity) tags.push(link(markdownText(finding.severity), links?.severity(finding.severity)))
  if (finding?.classification === 'DEFECT') tags.push(link('Defect', links?.classification('DEFECT')))
  const evidence = finding?.citations?.length
    ? finding.citations.map(citation => citationLink(citation, context)).join(', ')
    : sentence(truncate(item.evidence, maxEvidenceLength))
  const lines = [
    `- ${checkbox ? '[ ] ' : ''}${[checks, ...tags].join(' · ')}`,
    `  - **Gap:** ${sentence(finding?.title ?? 'Gap')}`,
  ]
  const reference = links?.check(item.checkIds[0])
  if (reference?.rule) lines.push(`  - **Rule:** ${link(proseText(reference.rule), reference.sources[0]?.url)}`)
  lines.push(`  - **Evidence:** ${evidence}`)
  if (finding?.additiveFix) lines.push(`  - **Fix:** ${sentence(finding.additiveFix)}`)
  return lines.join('\n')
}

// The component sub-issue body, also used as the readable report in the component's run artifact.
export function renderComponentBody({report, run, repoUrl}) {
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

function changeSince(now, before) {
  if (typeof before !== 'number') return ''
  const delta = now - before
  return ` (${delta > 0 ? '+' : ''}${delta === 0 ? 'no change' : delta} since last run)`
}

export function namingLine(naming) {
  if (!naming) return null
  const line = `**Naming:** ${naming.partNames} part names · ${naming.singleUse} used by one component`
  if (naming.docsMismatches === undefined) return line
  const docs = [
    `${naming.docsMismatches} parts`,
    `${naming.propDifferences ?? 0} props that differ from TypeScript`,
    ...(naming.noDocsFile === undefined ? [] : [`${naming.noDocsFile} components with parts and no docs.json`]),
  ]
  const crossCheck =
    naming.docGenVsRuntime === undefined
      ? ''
      : `\n\n**doc-gen vs runtime:** ${naming.docGenVsRuntime} parts to investigate`
  const callbacks =
    naming.positionalCallbacks === undefined
      ? ''
      : `\n\n**Positional state callbacks:** ${naming.positionalCallbacks}${changeSince(naming.positionalCallbacks, naming.positionalCallbacksBefore)}`
  return `${line}\n\n**docs.json mismatches:** ${docs.join(' · ')}${crossCheck}${callbacks}`
}

function renderTrackingBody({reports, run, repoUrl, naming}) {
  const links = createLinks(run.sha, repoUrl)
  const rows = reports
    .map(report => ({report, summary: summarizeAudit(report.audit)}))
    .sort((a, b) => a.report.audit.component.localeCompare(b.report.audit.component))
  const open = rows.filter(({summary}) => !summary.done).length
  const lines = [
    `Component API health for Primer React, checked against [ADR-026](${links.adr}) with the [component API rubric](${links.rubric}). Each component has one sub-issue.`,
    '',
    `**Components:** ${rows.length} · **Open:** ${open} · **Done:** ${rows.length - open}`,
  ]
  const namingText = namingLine(naming)
  if (namingText) lines.push('', namingText)
  lines.push('', '| Component | Score | To fix | Needs evidence | Optional |', '| :-- | :-- | --: | --: | --: |')
  for (const {report, summary} of rows) {
    lines.push(
      `| ${markdownText(report.audit.component)} | ${scoreText(report.grade)} | ${summary.toFix.length} | ${summary.needsEvidence.length} | ${summary.optional.length} |`,
    )
  }
  if (rows.length === 0) lines.push('| No components graded yet | | | | |')
  lines.push('', `Last updated by ${runLabel(run.url)}.`)
  return lines.join('\n')
}

// The issues a sync would write, as one Markdown file. Turning on issue writes is a follow-up.
export function renderIssuePreview({reports, run, repoUrl, naming}) {
  const sections = [
    '# Component API health: issue preview',
    '',
    'Issues are not written. This is what the tracking issue and each component sub-issue would contain.',
    '',
    `## ${trackingTitle}`,
    '',
    '~~~~markdown',
    renderTrackingBody({reports, run, repoUrl, naming}),
    '~~~~',
  ]
  for (const report of [...reports].sort((a, b) => a.audit.component.localeCompare(b.audit.component))) {
    sections.push('', `## ${report.audit.component} API health`, '', '~~~~markdown')
    sections.push(renderComponentBody({report, run, repoUrl}).body, '~~~~')
  }
  return sections.join('\n')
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

function shortSha(sha) {
  return sha ? `\`${String(sha).slice(0, 7)}\`` : 'unknown commit'
}

// The job summary: every component with its current result, then what changed this run.
function storybookLine(storybook) {
  if (!storybook) return null
  if (!storybook.url) return '**Storybook:** no deployed build for this commit.'
  const deployed = link('deployed build', storybook.url)
  if (storybook.matches) return `**Storybook:** ${deployed} from this commit.`
  const from = storybook.builtFrom ? `is from ${shortSha(storybook.builtFrom)}` : 'has no known commit'
  return `**Storybook:** the ${deployed} ${from}, so the grader did not use it.`
}

export function renderSummary({entries, results, run, storybook, errors = [], previewName, naming}) {
  const links = createLinks(run.sha, run.repoUrl)
  const graded = results.filter(result => result.meta)
  const failed = results.filter(result => result.error)
  const count = decision => entries.filter(entry => entry.decision === decision).length
  const lines = [
    '# Component API health',
    '',
    `[Rubric](${links.rubric}) ${rubricVersion} at ${shortSha(run.sha)} · [ADR-026](${links.adr}) · Graded: ${graded.length} · Unchanged: ${count('unchanged')} · Queued: ${count('queued')}${failed.length > 0 ? ` · Failed: ${failed.length}` : ''}`,
    '',
    ...(naming ? [namingLine(naming), ''] : []),
    ...(storybook ? [storybookLine(storybook), ''] : []),
    `Issues are not written. The planned issues are in the \`${previewName}\` artifact.`,
    '',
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

  const withReports = graded.filter(result => result.reportMarkdown)
  if (withReports.length > 0) lines.push('', '## Reports')
  for (const result of withReports) {
    const body = result.reportMarkdown.trim().replace(/^(#{1,4}) /gm, '$1## ')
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
    assert(auditPath, 'Usage: node script/component-api-report.mjs <audit.json> [rubric-sha]')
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
