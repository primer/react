import {spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {test} from 'vitest'
import assert from 'node:assert/strict'
import {checks} from './component-api/scorecard.ts'
import type {Audit} from './component-api/scorecard.ts'
import {loadReport, renderSummary} from './component-api-report.ts'
import type {SummaryResult} from './component-api-report.ts'
import {
  artifactPrefix,
  buildMeta,
  bundleFiles,
  changedChecks,
  commandPrepare,
  compareResults,
  findPreviousArtifacts,
  listComponents,
  gradeArtifactName,
  planRun,
  touchedComponents,
} from './component-api-health.ts'

const sha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const run = {
  id: '2',
  url: 'https://github.com/primer/react/actions/runs/2',
  repoUrl: 'https://github.com/primer/react',
  sha,
  startedAt: '2026-12-02T07:00:00Z',
}

function component(
  name: string,
  {
    fingerprint = `fp-${name}`,
    source = `src-${name}`,
    previous,
  }: {fingerprint?: string; source?: string; previous?: ReturnType<typeof previousMeta>} = {},
) {
  return {name, slug: name.toLowerCase(), fingerprint, source, inputs: {}, previous}
}

type PreviousMeta = NonNullable<Parameters<typeof compareResults>[0]> & {
  fingerprint: string
  source: string
  gradedAt: string
}

function previousMeta(name: string, overrides: Partial<PreviousMeta> = {}) {
  const meta: PreviousMeta = {
    fingerprint: `fp-${name}`,
    source: `src-${name}`,
    gradedAt: '2026-11-01',
    score: '90.0/100 (A)',
    status: 'complete',
    toFix: [],
    sourceSha: sha,
    ...overrides,
  }
  return {
    meta,
    artifactUrl: `https://github.com/primer/react/actions/runs/1/artifacts/${name}`,
    directory: `previous/${name}`,
  }
}

function audit({gaps = []}: {gaps?: ReadonlyArray<string>} = {}): Audit {
  const result: Audit = {
    component: 'Button',
    sourceSha: sha,
    checks: Object.keys(checks).map(id => ({id, verdict: 'PASS', evidence: `Verified ${id}`})),
    findings: [],
  }
  for (const [index, checkId] of gaps.entries()) {
    const rowIndex = result.checks.findIndex(item => item.id === checkId)
    assert.ok(rowIndex >= 0)
    result.checks[rowIndex] = {...result.checks[rowIndex], verdict: 'GAP', findingId: `F${index}`}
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

function report(options?: Parameters<typeof audit>[0]) {
  return loadReport(JSON.stringify(audit(options)))
}

test('lists documented, non-deprecated components that have their own directory', async () => {
  const names = (await listComponents()).map(item => item.name)
  assert.ok(names.includes('Button'))
  assert.ok(!names.includes('Flash'))
  const directories = Object.fromEntries((await listComponents()).map(item => [item.name, item.directory]))
  assert.equal(directories.Tooltip, 'packages/react/src/TooltipV2')
  assert.equal(directories.Tabs, 'packages/react/src/experimental/Tabs')
  assert.equal(directories['Tabs.experimental'], undefined)
  assert.equal(directories.Banner, 'packages/react/src/Banner')
  assert.equal(directories['Banner.experimental'], 'packages/react/src/experimental/Banner')

  const head = mkdtempSync(path.join(import.meta.dirname, '.component-api-head-'))
  try {
    for (const [dir, importPath] of [
      ['NewThing', '@primer/react'],
      ['EarlierDir', '@primer/react/next'],
    ]) {
      const directory = path.join(head, 'packages/react/src', dir)
      mkdirSync(directory, {recursive: true})
      writeFileSync(path.join(directory, 'NewThing.docs.json'), JSON.stringify({name: 'NewThing', importPath}))
    }
    const components = await listComponents(head)
    assert.deepEqual(components, [
      {name: 'NewThing', directory: 'packages/react/src/NewThing'},
      {name: 'NewThing.next', directory: 'packages/react/src/EarlierDir'},
    ])
    assert.deepEqual(touchedComponents(components, ['packages/react/src/EarlierDir/NewThing.docs.json']), [
      'NewThing.next',
    ])
  } finally {
    rmSync(head, {recursive: true, force: true})
  }
})

test('reserves slots for never-graded components, then grades the oldest grades first', () => {
  const components = [
    component('Avatar', {previous: previousMeta('Avatar')}),
    component('Button', {source: 'src-new', fingerprint: 'fp-new', previous: previousMeta('Button')}),
    component('Dialog'),
    component('Label', {fingerprint: 'fp-rubric', previous: previousMeta('Label', {gradedAt: '2026-10-01'})}),
    component('Link'),
  ]
  const {entries, batch} = planRun(components, {batchSize: 3})
  assert.deepEqual(batch, ['Dialog', 'Link', 'Label'])
  assert.deepEqual(planRun(components, {batchSize: 4}).batch, ['Dialog', 'Link', 'Label', 'Button'])
  assert.deepEqual(planRun(components, {batchSize: 3, newSlots: 1}).batch, ['Dialog', 'Label', 'Button'])
  const byName = Object.fromEntries(entries.map(entry => [entry.name, entry]))
  assert.equal(byName.Avatar.decision, 'unchanged')
  assert.equal(byName.Button.reason, 'source changed')
  assert.equal(byName.Label.reason, 'rubric or grader changed')
  assert.equal(byName.Button.decision, 'queued')
  assert.equal(byName.Link.reason, 'not graded yet')

  const forced = planRun(components, {force: true, batchSize: 5})
  assert.equal(forced.entries.find(entry => entry.name === 'Avatar')?.reason, 'forced')
  assert.throws(() => planRun(components, {batchSize: 6}), /Batch size/)
})

test('reports new and fixed findings since the last grade', async () => {
  const before = buildMeta({
    report: report({gaps: ['PART-AS', 'MERGE-REF']}),
    fingerprint: component('Button', {fingerprint: 'a'}),
    run,
  })
  const after = buildMeta({
    report: report({gaps: ['PART-AS', 'MIG-01']}),
    fingerprint: component('Button', {fingerprint: 'b'}),
    run,
  })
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
  assert.deepEqual(compareResults(before, {...after, needsEvidence: ['MERGE-REF']}).resolved, [])
})

test('the summary lists every component with its change since the last run', async () => {
  const graded = report({gaps: ['PART-AS']})
  const meta = buildMeta({report: graded, fingerprint: component('Button', {fingerprint: 'b'}), run})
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
        corrected: ['RESP-01 PASS → N/A'],
        artifactUrl: `${run.url}/artifacts/9`,
        reportMarkdown: '# Button API health\n\n### To fix (1)\n',
      },
      {name: 'Link', error: 'audit is for Label'},
    ],
    run,
    naming: {partNames: 74, singleUse: 41, docsMismatches: 9, propDifferences: 1339},
  })
  assert.match(summary, /shared code it imports.+do not trigger a regrade/)
  assert.match(summary, /> \[!WARNING\]\n> Recorded 1 of 2 planned grades\./)
  assert.match(summary, /\| Avatar \| 90\.0\/100 \(A\) \| Unchanged \| \[`2128032`\]\(.+\/artifacts\/Avatar\) \|/)
  assert.match(
    summary,
    /\| Button \| .+ \| 100\.0\/100 \(A\) → .+ · 1 new · Script verdicts applied: RESP-01 PASS → N\/A \| \[this run\]\(.+\/artifacts\/9\) \|/,
  )
  assert.match(summary, /\| Dialog \| — \| Queued: not graded yet \| — \|/)
  assert.match(summary, /\| Link \| 90\.0\/100 \(A\) \| Not graded, kept last result: audit is for Label \|/)
  assert.match(summary, /<details><summary>Button: /)
})

test('finds the newest unexpired artifact per component from scheduled or dispatched runs', async () => {
  const calls: Array<string> = []
  const api = {
    async get(endpoint: string): Promise<unknown> {
      calls.push(endpoint)
      if (endpoint.startsWith('/actions/workflows/')) {
        const response: unknown = JSON.parse(`{"workflow_runs": [
          {"id": 3, "event": "pull_request", "html_url": "u/3"},
          {"id": 2, "event": "schedule", "html_url": "u/2"},
          {"id": 1, "event": "workflow_dispatch", "html_url": "u/1"}
        ]}`)
        return response
      }
      const id = Number(endpoint.match(/runs\/(\d+)/)?.[1])
      assert.ok(id === 1 || id === 2)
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
  assert.equal(found.get('component-api-grade-a')?.id, 20)
  assert.equal(found.get('component-api-grade-b')?.id, 11)
  assert.equal(found.get('component-api-grade-b')?.artifactUrl, 'u/1/artifacts/11')
  assert.ok(!calls.some(call => call.includes('runs/3/')))
})

test('each component artifact has the audit, calculation, meta and scorecard', async () => {
  const graded = report({gaps: ['PART-AS']})
  const meta = buildMeta({report: graded, fingerprint: component('Button', {fingerprint: 'b'}), run})
  const files = bundleFiles({report: graded, meta, run})
  assert.deepEqual(Object.keys(files).sort(), ['audit.json', 'calculation.json', 'meta.json', 'report.md'])
  assert.match(files['report.md'], /PART-AS/)
})

test('summarize exits nonzero unless every planned grade was recorded', () => {
  const script = fileURLToPath(new URL('./component-api-health.ts', import.meta.url))
  const meta = buildMeta({report: report(), fingerprint: component('Button', {fingerprint: 'b'}), run})
  const graded = (name: string): SummaryResult => {
    return {name, slot: 1, meta, change: compareResults(null, meta), addedItems: []}
  }
  const summarize = (batch: ReadonlyArray<string>, results: ReadonlyArray<SummaryResult>) => {
    const dir = mkdtempSync(path.join(import.meta.dirname, '.component-api-health-'))
    try {
      const entries = batch.map(name => ({name, slug: name.toLowerCase(), decision: 'grade'}))
      writeFileSync(path.join(dir, 'plan.json'), JSON.stringify({run, entries, batch, errors: []}))
      mkdirSync(path.join(dir, 'out'))
      writeFileSync(path.join(dir, 'out', 'state.json'), JSON.stringify({results, errors: [], naming: null}))
      const env = {...process.env, GITHUB_STEP_SUMMARY: '', GITHUB_OUTPUT: ''}
      return spawnSync(process.execPath, [script, 'summarize', '--plan', dir, '--out', path.join(dir, 'out')], {
        encoding: 'utf8',
        env,
      })
    } finally {
      rmSync(dir, {recursive: true, force: true})
    }
  }

  const none = summarize(['Button', 'Link'], [])
  assert.equal(none.status, 1)
  assert.match(none.stdout, /::error::Recorded 0 of 2 planned grades/)
  const some = summarize(
    ['Button', 'Link'],
    [graded('Button'), {name: 'Link', error: 'F4 cites a missing file: packages/react/src/Link.tsx'}],
  )
  assert.equal(some.status, 1)
  assert.match(some.stdout, /::error::Recorded 1 of 2 planned grades/)
  const all = summarize(['Button', 'Link'], [graded('Button'), graded('Link')])
  assert.equal(all.status, 0, all.stderr)
  assert.doesNotMatch(all.stdout, /::error::/)
  assert.equal(summarize([], []).status, 0)
})

test('PR runs grade touched components, compare checks with main and keep their own artifacts', () => {
  const components = [
    {name: 'Button', directory: 'packages/react/src/Button'},
    {name: 'ButtonGroup', directory: 'packages/react/src/ButtonGroup'},
    {name: 'Tooltip', directory: 'packages/react/src/TooltipV2'},
  ]
  const files = ['packages/react/src/Button/Button.tsx', 'packages/react/src/TooltipV2/Tooltip.tsx', 'README.md']
  assert.deepEqual(touchedComponents(components, files), ['Button', 'Tooltip'])
  assert.equal(gradeArtifactName('button-1'), `${artifactPrefix}button-1`)
  assert.ok(!gradeArtifactName('button-1', 8954).startsWith(artifactPrefix))

  const before = {
    audits: [
      {
        checks: [
          {id: 'PART-AS', verdict: 'GAP'},
          {id: 'MIG-01', verdict: 'PASS'},
        ],
      },
    ],
  }
  const after = {
    checks: [
      {id: 'PART-AS', verdict: 'PASS'},
      {id: 'MIG-01', verdict: 'PASS'},
      {id: 'X', verdict: 'GAP'},
    ],
  }
  assert.deepEqual(changedChecks(before, after), ['PART-AS GAP → PASS'])

  const meta = buildMeta({report: report(), fingerprint: component('Button', {fingerprint: 'b'}), run})
  const previous = previousMeta('Button', {score: '80.0/100 (B)'})
  const change = {...compareResults(previous.meta, meta), checks: ['PART-AS GAP → PASS']}
  const summary = renderSummary({
    entries: [{name: 'Button', decision: 'grade', previous}],
    results: [{name: 'Button', meta, change, addedItems: []}],
    run: {...run, pr: 8954},
  })
  assert.match(
    summary,
    /\[PR #8954\]\(https:\/\/github\.com\/primer\/react\/pull\/8954\) compared with the latest grades from `main`/,
  )
  assert.match(summary, /80\.0\/100 \(B\) → .+ · Checks: PART-AS GAP → PASS/)
})

test('prepare writes the component list, audited source SHA and previous audits', async () => {
  const dir = mkdtempSync(path.join(import.meta.dirname, '.component-api-prepare-'))
  try {
    mkdirSync(path.join(dir, 'previous/button'), {recursive: true})
    writeFileSync(path.join(dir, 'previous/button/audit.json'), '{"checks":[]}')
    mkdirSync(path.join(dir, 'previous/button-experimental'), {recursive: true})
    writeFileSync(path.join(dir, 'previous/button-experimental/audit.json'), '{"component":"Button.experimental"}')
    const entries = [
      {name: 'Button', previous: {directory: 'previous/button'}},
      {name: 'Button.experimental', previous: {directory: 'previous/button-experimental'}},
      {name: 'Action Bar'},
    ]
    const batch = entries.map(({name}) => name)
    writeFileSync(path.join(dir, 'plan.json'), JSON.stringify({run, entries, batch}))
    const out = path.join(dir, 'grades')
    await commandPrepare({plan: dir, out})
    assert.deepEqual(JSON.parse(readFileSync(path.join(out, 'components.json'), 'utf8')), {
      components: ['Button', 'Button.experimental', 'Action Bar'],
      sourceSha: sha,
    })
    assert.equal(readFileSync(path.join(out, 'Button.previous.json'), 'utf8'), '{"checks":[]}')
    assert.equal(
      readFileSync(path.join(out, 'Button.experimental.previous.json'), 'utf8'),
      '{"component":"Button.experimental"}',
    )

    // PR runs audit the PR head; rubric links keep the grader's run.sha.
    const prSha = 'a'.repeat(40)
    writeFileSync(
      path.join(dir, 'plan.json'),
      JSON.stringify({run: {...run, sourceSha: prSha}, entries, batch: ['Button']}),
    )
    await commandPrepare({plan: dir, out})
    assert.equal(JSON.parse(readFileSync(path.join(out, 'components.json'), 'utf8')).sourceSha, prSha)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
