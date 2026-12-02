// The one renderer for component API grades: the scorecard (report.md), the dry-run issue preview
// and the nightly job summary. Also loads and verifies audits. Nothing here calls the GitHub API.
// CLI: node script/component-api-report.mjs <audit.json> [rubric-sha] prints the scorecard.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {
  assert,
  calculateAudit,
  checks,
  severities,
} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

const maxInputLength = 60_000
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
