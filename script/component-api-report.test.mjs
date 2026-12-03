import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateAudit,
  checkReferences,
  checks,
  catalogUrl,
  rubricUrl,
} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {
  checkSourceSha,
  crossCheckDeterministic,
  loadReport,
  markdownText,
  proseText,
  renderComponentBody,
  renderIssuePreview,
  summarizeAudit,
  verifyCitations,
} from './component-api-report.mjs'

const sourceSha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const repoUrl = 'https://github.com/primer/react'
const candidateId = Object.keys(checks).find(id => checks[id].weight === 0)

function run(id) {
  return {url: `${repoUrl}/actions/runs/${id}`, sha: sourceSha}
}

function createAudit(component = 'TestComponent') {
  return {
    component,
    sourceSha,
    checks: Object.keys(checks).map(id => ({id, verdict: 'PASS', evidence: `Verified ${id}`})),
    findings: [],
  }
}

function setGap(audit, checkId, findingId, {severity = 'FIX', classification = 'ADR GAP'} = {}) {
  Object.assign(
    audit.checks.find(row => row.id === checkId),
    {verdict: 'GAP', findingId},
  )
  const finding = {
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

function report(audit) {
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
  const audit = createAudit()
  setGap(audit, 'PART-01', 'F-1')
  Object.assign(
    audit.checks.find(row => row.id === 'PART-DOCS'),
    {verdict: 'GAP', findingId: 'F-1'},
  )
  setGap(audit, 'MIG-01', 'D-1', {severity: 'BLOCK', classification: 'DEFECT'})
  setGap(audit, candidateId, 'C-1')
  Object.assign(
    audit.checks.find(row => row.id === 'PART-AS'),
    {verdict: 'NOT MEASURED', reason: 'No render test ran'},
  )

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

  const clean = createAudit()
  setGap(clean, candidateId, 'C-1')
  assert.equal(summarizeAudit(clean).done, true)
})

test('previews the tracking issue and a component sub-issue with a checklist', () => {
  const audit = createAudit()
  setGap(audit, 'MERGE-REF', 'F-1')
  const missing = audit.checks.find(item => item.id === 'MIG-01')
  missing.verdict = 'NOT MEASURED'
  missing.reason = 'Tests did not run'
  const preview = renderIssuePreview({
    reports: [report(audit)],
    run: run(1),
    repoUrl,
    naming: {
      partNames: 74,
      singleUse: 41,
      docsMismatches: 9,
      propDifferences: 1339,
      noDocsFile: 5,
      docGenVsRuntime: 0,
      positionalCallbacks: 19,
      positionalCallbacksBefore: 21,
    },
  })
  assert.match(preview, /^## Component API health$/m)
  assert.match(preview, /^## TestComponent API health$/m)
  assert.match(
    preview,
    /\*\*Naming:\*\* 74 part names · 41 used by one component\n\n\*\*docs\.json mismatches:\*\* 9 parts · 1339 props that differ from TypeScript · 5 components with parts and no docs\.json\n\n\*\*doc-gen vs runtime:\*\* 0 parts to investigate\n\n\*\*Positional state callbacks:\*\* 19 \(-2 since last run\)/,
  )
  assert.match(preview, /\| TestComponent \| 93\.7\/100 \(A\) · 1 not measured \| 1 \| 1 \| 0 \|/)
  assert.ok(
    preview.includes(
      [
        `- [ ] **[\`MERGE-REF\`](${catalogUrl(sourceSha, 'MERGE-REF')})** · [FIX](${rubricUrl(sourceSha, 'severity-fix')})`,
        '  - **Gap:** Finding F-1.',
        `  - **Rule:** [${proseText(checkReferences(sourceSha)['MERGE-REF'].rule)}](${checkReferences(sourceSha)['MERGE-REF'].sources[0].url})`,
        `  - **Evidence:** [\`TestComponent.tsx:10-12\`](${repoUrl}/blob/${sourceSha}/packages/react/src/TestComponent.tsx#L10-L12)`,
        '  - **Fix:** Add the requirement while preserving existing props.',
      ].join('\n'),
    ),
  )
  assert.match(
    preview,
    /- \*\*\[`MIG-01`\]\(.+scorecard-calculator\.mjs\?plain=1#L\d+\)\*\* not measured: Tests did not run\./,
  )
  assert.doesNotMatch(preview, /<!--/)
  assert.match(preview, /^### Check results$/m)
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

test('rejects citations to missing files or lines past the end of a file', async () => {
  const audit = createAudit()
  const finding = setGap(audit, 'MERGE-REF', 'F-1')
  const files = {'/repo/packages/react/src/TestComponent.tsx': 'a\nb\nc\nd\ne\nf\ng\nh\ni\nj\nk\nl'}
  const readText = async file => {
    if (!(file in files)) throw new Error('missing')
    return files[file]
  }
  await verifyCitations(report(audit), '/repo', readText)

  finding.citations[0].line = '40'
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /which has 12 lines/)
  finding.citations[0] = {path: 'packages/react/src/Missing.tsx', line: '1', sha: sourceSha}
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /missing file/)
  finding.citations[0] = {path: '../outside.tsx', line: '1', sha: sourceSha}
  await assert.rejects(verifyCitations(report(audit), '/repo', readText), /outside the repository/)
})

test('rejects an audit whose verdicts disagree with the deterministic check script', () => {
  const audit = createAudit()
  setGap(audit, 'PART-AS', 'F-1')
  const validated = report(audit)
  assert.doesNotThrow(() =>
    crossCheckDeterministic(validated, {
      checks: [
        {id: 'PART-AS', verdict: 'GAP'},
        {id: 'PART-DOCS', verdict: 'UNRESOLVED'},
      ],
    }),
  )
  assert.throws(
    () => crossCheckDeterministic(validated, {checks: [{id: 'PART-AS', verdict: 'PASS'}]}),
    /PART-AS is GAP in the audit and PASS in the check script/,
  )
})

test('finding prose keeps code spans and stays inert outside them', () => {
  assert.equal(
    proseText('`Button.LeadingVisual` has no `as` prop, see @octocat #12 <b>x</b> and a stray ` tick'),
    '`Button.LeadingVisual` has no `as` prop, see @\u200boctocat #\u200b12 \\<b\\>x\\</b\\> and a stray \\` tick',
  )
})

test('agent text cannot mention users, link issues, or inject HTML', () => {
  assert.equal(markdownText('@octocat see #12 <img src=x>\nnext'), '@\u200boctocat see #\u200b12 \\<img src=x\\> next')
})
