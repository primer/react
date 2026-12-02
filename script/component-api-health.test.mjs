import test from 'node:test'
import assert from 'node:assert/strict'
import {candidateChecks, checks} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {validateReportInput} from './component-api-grade-report.mjs'
import {
  buildMeta,
  bundleFiles,
  compareResults,
  findPreviousArtifacts,
  listComponents,
  planRun,
  renderSummary,
} from './component-api-health.mjs'

const sha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const run = {
  id: '2',
  url: 'https://github.com/primer/react/actions/runs/2',
  repoUrl: 'https://github.com/primer/react',
  sha,
  startedAt: '2026-12-02T07:00:00Z',
}

function component(name, {fingerprint = `fp-${name}`, source = `src-${name}`, previous} = {}) {
  return {name, slug: name.toLowerCase(), fingerprint, source, inputs: {}, previous}
}

function previousMeta(name, overrides = {}) {
  return {
    meta: {
      fingerprint: `fp-${name}`,
      source: `src-${name}`,
      gradedAt: '2026-11-01',
      score: '90.0/100 (A)',
      status: 'CONCLUSIVE',
      toFix: [],
      sourceSha: sha,
      ...overrides,
    },
    artifactUrl: `https://github.com/primer/react/actions/runs/1/artifacts/${name}`,
    directory: `previous/${name}`,
  }
}

function audit({gaps = []} = {}) {
  const result = {
    component: 'Button',
    sourceSha: sha,
    pendingHuman: false,
    checks: Object.keys(checks).map(id => ({
      id,
      verdict: 'PASS',
      evidenceClass: id === 'TYPE-01' ? 'EXECUTION VERIFIED' : 'SOURCE VERIFIED',
      evidence: `Verified ${id}`,
    })),
    findings: [],
    candidateChecks: Object.keys(candidateChecks).map(id => ({
      id,
      verdict: 'N/A',
      evidenceClass: 'SOURCE VERIFIED',
      evidence: 'n/a',
      reason: 'Not used',
    })),
    candidateFindings: [],
    contractFindings: [],
  }
  for (const [index, checkId] of gaps.entries()) {
    const row = result.checks.find(item => item.id === checkId)
    row.verdict = 'GAP'
    row.findingId = `F${index}`
    result.findings.push({
      id: `F${index}`,
      classification: 'ADR GAP',
      severity: 'FIX',
      checkId,
      section: checks[checkId].section,
      status: 'OPEN',
      title: `\`${checkId}\` gap`,
      reachableUseCase: 'A consumer composes Button',
      observedGap: 'Gap',
      additiveFix: 'Fix it',
      citations: [{path: 'packages/react/src/Button/Button.tsx', line: '3', sha}],
    })
  }
  return result
}

function report(options) {
  return validateReportInput({auditJson: JSON.stringify(audit(options))})
}

test('lists documented, non-deprecated components that have their own directory', async () => {
  const names = (await listComponents()).map(item => item.name)
  assert.ok(names.includes('Button'))
  assert.ok(names.includes('Tooltip'))
  assert.ok(!names.includes('Flash'))
})

test('grades changed components first, skips unchanged ones, and queues the rest', () => {
  const components = [
    component('Avatar', {previous: previousMeta('Avatar')}),
    component('Button', {source: 'src-new', fingerprint: 'fp-new', previous: previousMeta('Button')}),
    component('Dialog'),
    component('Label', {fingerprint: 'fp-rubric', previous: previousMeta('Label', {gradedAt: '2026-10-01'})}),
    component('Link'),
  ]
  const {entries, batch} = planRun(components, {batchSize: 3})
  assert.deepEqual(batch, ['Button', 'Label', 'Dialog'])
  const byName = Object.fromEntries(entries.map(entry => [entry.name, entry]))
  assert.equal(byName.Avatar.decision, 'unchanged')
  assert.equal(byName.Button.reason, 'source changed')
  assert.equal(byName.Label.reason, 'rubric or grader changed')
  assert.equal(byName.Link.decision, 'queued')
  assert.equal(byName.Link.reason, 'not graded yet')

  const forced = planRun(components, {force: true, batchSize: 5})
  assert.equal(forced.entries.find(entry => entry.name === 'Avatar').reason, 'forced')
  assert.throws(() => planRun(components, {batchSize: 6}), /Batch size/)
})

test('reports new and fixed findings since the last grade', async () => {
  const before = buildMeta({report: report({gaps: ['PART-AS', 'MERGE-REF']}), fingerprint: {fingerprint: 'a'}, run})
  const after = buildMeta({report: report({gaps: ['PART-AS', 'MIG-01']}), fingerprint: {fingerprint: 'b'}, run})
  const change = compareResults(before, after)
  assert.deepEqual(
    change.added.map(item => item.key),
    ['MIG-01'],
  )
  assert.deepEqual(
    change.resolved.map(item => item.key),
    ['MERGE-REF'],
  )
  assert.equal(compareResults(null, after).kind, 'new')
})

test('the summary lists every component with its change since the last run', async () => {
  const graded = report({gaps: ['PART-AS']})
  const meta = buildMeta({report: graded, fingerprint: {fingerprint: 'b'}, run})
  const previous = previousMeta('Button', {score: '100.0/100 (A)'})
  const change = compareResults(previous.meta, meta)
  const summary = renderSummary({
    entries: [
      {name: 'Avatar', decision: 'unchanged', previous: previousMeta('Avatar')},
      {name: 'Button', decision: 'grade', previous},
      {name: 'Dialog', decision: 'queued', reason: 'not graded yet'},
      {name: 'Link', decision: 'grade', previous: previousMeta('Link')},
    ],
    results: [
      {name: 'Button', meta, change, addedItems: [], artifactUrl: `${run.url}/artifacts/9`},
      {name: 'Link', error: 'audit is for Label'},
    ],
    run,
    previewName: 'component-api-issue-preview',
  })
  assert.match(
    summary,
    /\| Avatar \| 90\.0\/100 \(A\) \| Conclusive \| Unchanged \| \[`2128032`\]\(.+\/artifacts\/Avatar\) \|/,
  )
  assert.match(summary, /\| Button \| .+ \| 100\.0\/100 \(A\) → .+ · 1 new \| \[this run\]\(.+\/artifacts\/9\) \|/)
  assert.match(summary, /\| Dialog \| — \| — \| Queued: not graded yet \| — \|/)
  assert.match(
    summary,
    /\| Link \| 90\.0\/100 \(A\) \| Conclusive \| Grade failed, kept last result: audit is for Label \|/,
  )
  assert.match(summary, /Issues are not written\./)
})

test('finds the newest unexpired artifact per component from scheduled or dispatched runs', async () => {
  const calls = []
  const api = {
    async get(endpoint) {
      calls.push(endpoint)
      if (endpoint.startsWith('/actions/workflows/')) {
        return {
          workflow_runs: [
            {id: 3, event: 'pull_request', html_url: 'u/3'},
            {id: 2, event: 'schedule', html_url: 'u/2'},
            {id: 1, event: 'workflow_dispatch', html_url: 'u/1'},
          ],
        }
      }
      const id = Number(endpoint.match(/runs\/(\d+)/)[1])
      return {
        artifacts: {
          2: [
            {id: 20, name: 'component-api-grade-a', expired: false},
            {id: 21, name: 'component-api-grade-b', expired: true},
          ],
          1: [
            {id: 10, name: 'component-api-grade-a', expired: false},
            {id: 11, name: 'component-api-grade-b', expired: false},
          ],
        }[id],
      }
    },
  }
  const found = await findPreviousArtifacts({
    api,
    names: ['component-api-grade-a', 'component-api-grade-b'],
    branch: 'main',
  })
  assert.equal(found.get('component-api-grade-a').id, 20)
  assert.equal(found.get('component-api-grade-b').id, 11)
  assert.equal(found.get('component-api-grade-b').artifactUrl, 'u/1/artifacts/11')
  assert.ok(!calls.some(call => call.includes('runs/3/')))
})

test('each component artifact has a readable report without issue markers', async () => {
  const graded = report({gaps: ['PART-AS']})
  const meta = buildMeta({report: graded, fingerprint: {fingerprint: 'b'}, run})
  const files = bundleFiles({report: graded, meta, run})
  assert.deepEqual(Object.keys(files).sort(), ['audit.json', 'calculation.json', 'meta.json', 'report.md'])
  assert.doesNotMatch(files['report.md'], /<!--/)
  assert.match(files['report.md'], /- \[ \] \*\*\[`PART-AS`\]/)
  assert.match(files['report.md'], /  - \*\*Rule:\*\* \[/)
})
