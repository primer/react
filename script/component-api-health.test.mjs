import test from 'node:test'
import assert from 'node:assert/strict'
import {checks} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {loadReport, renderSummary} from './component-api-report.mjs'
import {
  buildMeta,
  bundleFiles,
  compareResults,
  findPreviousArtifacts,
  findStorybook,
  listComponents,
  planRun,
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
      status: 'complete',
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
    checks: Object.keys(checks).map(id => ({id, verdict: 'PASS', evidence: `Verified ${id}`})),
    findings: [],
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
  return loadReport(JSON.stringify(audit(options)))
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
      {
        name: 'Button',
        meta,
        change,
        addedItems: [],
        artifactUrl: `${run.url}/artifacts/9`,
        reportMarkdown: '# Button API health\n\n### To fix (1)\n',
      },
      {name: 'Link', error: 'audit is for Label'},
    ],
    run,
    storybook: {
      url: 'https://primer.style/react/storybook/',
      builtFrom: '980b1bedab284479216539c0694dab9f99b6e3f2',
      matches: false,
    },
    previewName: 'component-api-issue-preview',
    naming: {partNames: 74, singleUse: 41, docsMismatches: 9, propDifferences: 1339, noDocsFile: 5, docGenVsRuntime: 0},
  })
  assert.match(
    summary,
    /\*\*Naming:\*\* 74 part names · 41 used by one component\n\n\*\*docs\.json mismatches:\*\* 9 parts · 1339 props that differ from TypeScript · 5 components with parts and no docs\.json\n\n\*\*doc-gen vs runtime:\*\* 0 parts to investigate/,
  )
  assert.match(summary, /\| Avatar \| 90\.0\/100 \(A\) \| Unchanged \| \[`2128032`\]\(.+\/artifacts\/Avatar\) \|/)
  assert.match(summary, /\| Button \| .+ \| 100\.0\/100 \(A\) → .+ · 1 new \| \[this run\]\(.+\/artifacts\/9\) \|/)
  assert.match(summary, /\| Dialog \| — \| Queued: not graded yet \| — \|/)
  assert.match(summary, /\| Link \| 90\.0\/100 \(A\) \| Not graded, kept last result: audit is for Label \|/)
  assert.match(summary, /Issues are not written\./)
  assert.match(
    summary,
    /## Reports\n\n<details><summary>Button: .+<\/summary>\n\n### Button API health\n\n##### To fix \(1\)\n\n<\/details>/,
  )
})

test('finds the newest unexpired artifact per component from scheduled or dispatched runs', async () => {
  const calls = []
  const api = {
    async get(endpoint) {
      calls.push(endpoint)
      if (endpoint.startsWith('/actions/workflows/')) {
        // GitHub REST response fields use snake_case.
        return JSON.parse(`{"workflow_runs": [
          {"id": 3, "event": "pull_request", "html_url": "u/3"},
          {"id": 2, "event": "schedule", "html_url": "u/2"},
          {"id": 1, "event": "workflow_dispatch", "html_url": "u/1"}
        ]}`)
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
  assert.match(files['report.md'], / {2}- \*\*Rule:\*\* \[/)
})

test('the deployed Storybook counts only when it was built from the graded commit', async () => {
  const api = responses => ({get: async endpoint => responses.find(([prefix]) => endpoint.startsWith(prefix))[1]})
  const production = api([
    ['/actions/workflows/deploy_production.yml/runs', JSON.parse(`{"workflow_runs": [{"head_sha": "${sha}"}]}`)],
  ])
  assert.deepEqual(await findStorybook({api: production, sha, branch: 'main', defaultBranch: 'main'}), {
    url: 'https://primer.style/react/storybook/',
    builtFrom: sha,
    matches: true,
  })
  const behind = api([['/actions/workflows/', JSON.parse(`{"workflow_runs": [{"head_sha": "abc"}]}`)]])
  assert.equal((await findStorybook({api: behind, sha, branch: 'main', defaultBranch: 'main'})).matches, false)

  const preview = api([
    [
      '/deployments?',
      [
        {id: 1, environment: 'github-pages'},
        {id: 2, environment: 'storybook-preview-8822'},
      ],
    ],
    [
      '/deployments/2/',
      JSON.parse(`[{"state": "success", "environment_url": "https://primer-1.drafts.github.io/storybook"}]`),
    ],
  ])
  assert.deepEqual(await findStorybook({api: preview, sha, branch: 'feature', defaultBranch: 'main'}), {
    url: 'https://primer-1.drafts.github.io/storybook',
    builtFrom: sha,
    matches: true,
  })
  const failed = api([
    ['/deployments?', [{id: 2, environment: 'storybook-preview-8822'}]],
    ['/deployments/2/', [{state: 'failure'}]],
  ])
  assert.equal((await findStorybook({api: failed, sha, branch: 'feature', defaultBranch: 'main'})).url, null)
})
