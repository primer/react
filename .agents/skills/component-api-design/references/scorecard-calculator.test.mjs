import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  calculateAudit,
  checkReferences,
  checks,
  findQuote,
  letterGrade,
  renderCatalog,
  resolveSource,
  rubricAnchors,
} from './scorecard-calculator.mjs'

const sourceSha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const scored = Object.keys(checks).filter(id => checks[id].weight > 0)

function createAudit() {
  return {
    component: 'TestComponent',
    sourceSha,
    checks: Object.keys(checks).map(id => ({id, verdict: 'PASS', evidence: `Verified ${id}`})),
    findings: [],
  }
}

function setGap(audit, checkId, findingId = `F-${checkId}`) {
  Object.assign(
    audit.checks.find(row => row.id === checkId),
    {verdict: 'GAP', findingId},
  )
  if (audit.findings.some(finding => finding.id === findingId)) return
  audit.findings.push({
    id: findingId,
    checkId,
    severity: 'FIX',
    classification: 'ADR GAP',
    title: `Finding ${findingId}`,
    reachableUseCase: 'A documented consumer renders the component',
    observedGap: 'The fixture records a missing requirement',
    additiveFix: 'Add the requirement and keep the existing API',
    citations: [{path: 'packages/react/src/TestComponent.tsx', line: '1', sha: sourceSha}],
  })
}

test('scored check weights total 100', () => {
  assert.equal(
    scored.reduce((sum, id) => sum + checks[id].weight, 0),
    100,
  )
})

test('score is PASS weight over PASS plus GAP weight, with N/A excluded', () => {
  const audit = createAudit()
  const [first, second] = scored
  setGap(audit, first)
  Object.assign(
    audit.checks.find(row => row.id === second),
    {verdict: 'N/A', reason: 'No parts'},
  )
  const result = calculateAudit(audit)
  const pass = 100 - checks[first].weight - checks[second].weight
  assert.equal(result.score, Number(((100 * pass) / (pass + checks[first].weight)).toFixed(1)))
  assert.equal(result.grade, letterGrade(result.score))
  assert.equal(result.status, 'complete')
})

test('NOT MEASURED and UNRESOLVED are counted next to the score and make it partial', () => {
  const audit = createAudit()
  Object.assign(
    audit.checks.find(row => row.id === scored[0]),
    {verdict: 'NOT MEASURED', reason: 'No harness case'},
  )
  Object.assign(
    audit.checks.find(row => row.id === scored[1]),
    {verdict: 'UNRESOLVED', reason: 'Conflicting evidence'},
  )
  const result = calculateAudit(audit)
  assert.equal(result.score, 100)
  assert.deepEqual([result.status, result.notMeasured, result.unresolved], ['partial', 1, 1])
})

test('weight-0 candidate checks never move the score or the status', () => {
  const audit = createAudit()
  const [gap, notMeasured] = Object.keys(checks).filter(id => checks[id].weight === 0)
  setGap(audit, gap)
  Object.assign(
    audit.checks.find(row => row.id === notMeasured),
    {verdict: 'NOT MEASURED', reason: 'No part shows the order'},
  )
  const result = calculateAudit(audit)
  assert.deepEqual([result.score, result.status, result.notMeasured], [100, 'complete', 0])
})

test('several GAP rows can share one finding', () => {
  const audit = createAudit()
  setGap(audit, scored[0], 'F-1')
  setGap(audit, scored[1], 'F-1')
  audit.findings[0].checkId = scored[0]
  assert.equal(calculateAudit(audit).sections.reduce((sum, section) => sum + section.findings, 0), 1)
})

test('validation rejects incomplete or inconsistent audits', () => {
  const cases = [
    [audit => audit.checks.pop(), /missing check row/],
    [audit => Object.assign(audit.checks[0], {verdict: 'N/A'}), /needs a reason/],
    [audit => Object.assign(audit.checks[0], {verdict: 'GAP'}), /needs a findingId/],
    [
      audit => {
        setGap(audit, scored[0])
        audit.findings[0].citations[0].sha = 'b'.repeat(40)
      },
      /citation SHA must match/,
    ],
    [
      audit => {
        setGap(audit, scored[0])
        audit.checks.find(row => row.id === scored[0]).verdict = 'PASS'
      },
      /needs a GAP row/,
    ],
  ]
  for (const [mutate, error] of cases) {
    const audit = createAudit()
    mutate(audit)
    assert.throws(() => calculateAudit(audit), error)
  }
})

test('checkReferences links every check to its catalog line and resolved sources', () => {
  const references = checkReferences('a'.repeat(40))
  const catalog = readFileSync(new URL('./scorecard-calculator.mjs', import.meta.url), 'utf8').split('\n')
  const rubric = readFileSync(new URL('./rubric.md', import.meta.url), 'utf8')
  assert.deepEqual(Object.keys(references).sort(), Object.keys(checks).sort())
  for (const reference of Object.values(references)) {
    const line = Number(reference.url.match(/\?plain=1#L(\d+)$/)[1])
    assert.ok(catalog[line - 1].startsWith(`  '${reference.id}': {`), reference.id)
    assert.ok(catalog[Number(reference.sectionUrl.match(/#L(\d+)$/)[1]) - 1].startsWith(`  ${reference.section}: '`))
    assert.equal(reference.rule, checks[reference.id].sources[0].quote)
  }
  for (const anchor of [...Object.values(rubricAnchors.classifications), ...Object.values(rubricAnchors.severities)]) {
    assert.ok(rubric.includes(`<a id="${anchor}"></a>`), anchor)
  }
  assert.throws(() => checkReferences('main'), /full commit SHA/)
})

test('findQuote returns the line range across line breaks', () => {
  const text = 'One\nThe component handler\nruns first.\nTwo'
  assert.deepEqual(findQuote(text, 'The component handler runs first.'), {start: 2, end: 3})
  assert.equal(findQuote(text, 'missing'), null)
  assert.throws(() => resolveSource({doc: 'ADR-026', quote: 'Not in the ADR.'}, () => 'Other text'), /Quote not found in ADR-026/)
})

test('renderCatalog lists every check with its rule', () => {
  const catalog = renderCatalog()
  for (const [id, check] of Object.entries(checks)) {
    assert.ok(catalog.includes(`#### ${id}: ${check.title}`), id)
    assert.ok(catalog.includes(`**Rule:** ${check.sources[0].quote}`), id)
  }
})
