import {test} from 'vitest'
import assert from 'node:assert/strict'
import {calculateAudit, checks} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import type {Audit, Finding} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {
  checkSourceSha,
  applyDeterministic,
  loadReport,
  markdownText,
  proseText,
  renderComponentBody,
  summarizeAudit,
  verifyCitations,
} from './component-api-report.ts'

const sourceSha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const repoUrl = 'https://github.com/primer/react'
function candidateCheckId() {
  const id = Object.keys(checks).find(id => checks[id].weight === 0)
  assert.ok(id)
  return id
}

function run(id: number) {
  return {url: `${repoUrl}/actions/runs/${id}`, sha: sourceSha}
}

function createAudit(component = 'TestComponent'): Audit {
  return {
    component,
    sourceSha,
    checks: Object.keys(checks).map(id => ({id, verdict: 'PASS', evidence: `Verified ${id}`})),
    findings: [],
  }
}

function auditRow(audit: Audit, checkId: string) {
  const row = audit.checks.find(row => row.id === checkId)
  assert.ok(row)
  return row
}

function setGap(
  audit: Audit,
  checkId: string,
  findingId: string,
  {severity = 'FIX', classification = 'ADR GAP'}: Partial<Pick<Finding, 'severity' | 'classification'>> = {},
) {
  Object.assign(auditRow(audit, checkId), {verdict: 'GAP', findingId})
  const finding: Finding = {
    id: findingId,
    checkId,
    severity,
    classification,
    title: `Finding ${findingId}`,
    reachableUseCase: 'A documented consumer renders the component',
    observedGap: 'The component misses a verified API requirement',
    additiveFix: 'Add the requirement while preserving existing props',
    citations: [{path: 'packages/react/src/TestComponent.tsx', line: '10-12', sha: sourceSha}],
  }
  audit.findings.push(finding)
  return finding
}

function report(audit: Audit) {
  return loadReport(JSON.stringify(audit))
}

test('loads one audit, wrapped or bare, and rejects a mismatched source SHA', () => {
  const audit = createAudit()
  assert.equal(report(audit).grade.status, calculateAudit(audit).status)
  assert.equal(
    loadReport(JSON.stringify({auditedSourceSha: sourceSha, audits: [audit]})).audit.component,
    'TestComponent',
  )
  const wrapped = {auditedSourceSha: '0'.repeat(40), audits: [audit]}
  assert.throws(() => loadReport(JSON.stringify(wrapped)), /source SHA must match/)
  assert.doesNotThrow(() => checkSourceSha(report(audit), sourceSha))
  assert.throws(() => checkSourceSha(report(audit), '0'.repeat(40)), /expected 0{40}/)
})

test('summarizes one to-fix line per finding, by severity, and keeps candidates optional', () => {
  const candidateId = candidateCheckId()
  const audit = createAudit()
  setGap(audit, 'PART-01', 'F-1')
  Object.assign(auditRow(audit, 'PART-DOCS'), {verdict: 'GAP', findingId: 'F-1'})
  setGap(audit, 'MIG-01', 'D-1', {severity: 'BLOCK', classification: 'DEFECT'})
  setGap(audit, candidateId, 'C-1')
  Object.assign(auditRow(audit, 'PART-AS'), {verdict: 'NOT MEASURED', reason: 'No render test ran'})

  const summary = summarizeAudit(audit)
  assert.deepEqual(
    summary.toFix.map(item => item.checkIds),
    [['MIG-01'], ['PART-01', 'PART-DOCS']],
  )
  assert.deepEqual(
    summary.optional.map(item => item.checkIds[0]),
    [candidateId],
  )
  assert.deepEqual(
    summary.needsEvidence.map(item => item.checkId),
    ['PART-AS'],
  )
  assert.equal(summary.done, false)

  Object.assign(auditRow(audit, 'MERGE-REF'), {verdict: 'GAP', findingId: 'C-1'})
  const last = summarizeAudit(audit).toFix.at(-1)
  assert.deepEqual(last?.checkIds.toSorted(), ['MERGE-REF', candidateId].toSorted())

  const clean = createAudit()
  setGap(clean, candidateId, 'C-1')
  assert.equal(summarizeAudit(clean).done, true)
})

test('links markdown evidence in plain view so line anchors work', () => {
  const audit = createAudit()
  const finding = setGap(audit, 'PART-DOCS', 'F-1')
  finding.citations = [
    {path: 'contributor-docs/adrs/adr-026-parts-based-composition.md', line: '110-117', sha: sourceSha},
  ]
  const {body} = renderComponentBody({report: report(audit), run: run(1), repoUrl})
  assert.match(body, /adr-026-parts-based-composition\.md\?plain=1#L110-L117\)/)
})

test('verifies citations to files, lines and directories', async () => {
  const audit = createAudit()
  const finding = setGap(audit, 'MERGE-REF', 'F-1')
  const files: Record<string, string> = {
    '/repo/packages/react/src/TestComponent.tsx': 'a\nb\nc\nd\ne\nf\ng\nh\ni\nj\nk\nl',
  }
  const readText = async (file: string) => {
    if (file === '/repo/packages/react/src/TooltipV2') {
      throw Object.assign(new Error('dir'), {code: 'EISDIR'})
    }
    if (!(file in files)) {
      throw new Error('missing')
    }
    return files[file]
  }
  await verifyCitations(report(audit), '/repo', readText)

  finding.citations[0].line = '40'
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /which has 12 lines/)
  finding.citations[0] = {path: 'packages/react/src/Missing.tsx', line: '1', sha: sourceSha}
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /missing file/)
  finding.citations[0] = {path: '../outside.tsx', line: '1', sha: sourceSha}
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /outside the repository/)

  finding.citations[0] = {path: 'packages/react/src/TooltipV2', line: '1', sha: sourceSha}
  await verifyCitations(report(audit), '/repo', readText)
  finding.citations[0].line = 'directory'
  assert.match(
    renderComponentBody({report: report(audit), run: run(1), repoUrl}).body,
    /\(https:\/\/github\.com\/primer\/react\/tree\/[0-9a-f]{40}\/packages\/react\/src\/TooltipV2\)/,
  )
})

test('applies definite check script verdicts and regrades', () => {
  const audit = createAudit()
  setGap(audit, 'PART-AS', 'F-1')
  const validated = report(audit)
  assert.equal(
    applyDeterministic(validated, {
      directory: 'packages/react/src/TestComponent',
      checks: [{id: 'PART-AS', verdict: 'UNRESOLVED', evidence: 'Not checked.'}],
    }),
    validated,
  )

  const corrected = applyDeterministic(validated, {
    directory: 'packages/react/src/TestComponent',
    checks: [
      {id: 'PART-AS', verdict: 'N/A', evidence: 'No parts.', reason: 'No parts'},
      {id: 'STRUCTURE-01', verdict: 'GAP', evidence: 'Component directory is src/Other.'},
    ],
  })
  assert.deepEqual(corrected.corrected, ['PART-AS GAP → N/A', 'STRUCTURE-01 PASS → GAP'])
  assert.deepEqual(
    corrected.audit.findings.map(finding => [finding.id, finding.checkId, finding.citations[0].path]),
    [['script-STRUCTURE-01', 'STRUCTURE-01', 'packages/react/src/TestComponent']],
  )
  assert.equal(auditRow(corrected.audit, 'PART-AS').verdict, 'N/A')
  assert.notEqual(corrected.grade.score, validated.grade.score)
})

test('agent text cannot mention users, link issues, or inject HTML, and code spans stay intact', () => {
  assert.equal(markdownText('@octocat see #12 <img src=x>\nnext'), '@\u200boctocat see #\u200b12 \\<img src=x\\> next')
  assert.equal(proseText('`a` @octocat <b> `'), '`a` @\u200boctocat \\<b\\> \\`')
})
