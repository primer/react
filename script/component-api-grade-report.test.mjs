import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateAudit,
  candidateChecks,
  checkReferences,
  checks,
  rubricUrl,
} from '../.agents/skills/component-api-design/references/scorecard-calculator.mjs'
import {
  checkReportScope,
  componentIssueStrategy,
  componentSlug,
  createDryRunApi,
  crossCheckDeterministic,
  createGitHubApi,
  markdownText,
  proseText,
  readIssueState,
  renderDryRunPlan,
  summarizeAudit,
  syncComponentHealth,
  trackingMarker,
  validateReportInput,
  verifyCitations,
} from './component-api-grade-report.mjs'

const sourceSha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
const repoUrl = 'https://github.com/primer/react'
const candidateId = Object.keys(candidateChecks)[0]
const executionChecks = new Set(['TYPE-01', 'TEST-01', 'INTERACTION-01'])

function run(id) {
  return {url: `${repoUrl}/actions/runs/${id}`, docsRef: sourceSha}
}

function createFinding({id, checkId, section, classification = 'ADR GAP', severity = 'FIX'}) {
  return {
    id,
    classification,
    severity,
    checkId,
    section,
    status: 'OPEN',
    title: `Finding ${id}`,
    reachableUseCase: 'A documented consumer renders the component',
    observedGap: 'The component misses a verified API requirement',
    additiveFix: 'Add the requirement while preserving existing props',
    citations: [{path: 'packages/react/src/TestComponent.tsx', line: '10-12', sha: sourceSha}],
  }
}

function createAudit(component = 'TestComponent') {
  return {
    component,
    sourceSha,
    pendingHuman: false,
    checks: Object.keys(checks).map(id => ({
      id,
      verdict: 'PASS',
      evidenceClass: executionChecks.has(id) ? 'EXECUTION VERIFIED' : 'SOURCE VERIFIED',
      evidence: `Verified ${id}`,
    })),
    findings: [],
    candidateChecks: Object.keys(candidateChecks).map(id => ({
      id,
      verdict: 'PASS',
      evidenceClass: 'SOURCE VERIFIED',
      evidence: `Verified ${id}`,
    })),
    candidateFindings: [],
    contractFindings: [],
  }
}

function setGap(audit, checkId, findingId, {candidate = false} = {}) {
  const rows = candidate ? audit.candidateChecks : audit.checks
  const row = rows.find(item => item.id === checkId)
  row.verdict = 'GAP'
  row.findingId = findingId
  const catalog = candidate ? candidateChecks : checks
  const finding = createFinding({id: findingId, checkId, section: catalog[checkId].section})
  ;(candidate ? audit.candidateFindings : audit.findings).push(finding)
  return finding
}

function createScorecard(audit) {
  const grade = calculateAudit(audit)
  const score =
    grade.scoreRange === null
      ? 'UNKNOWN'
      : `${grade.scoreRange.min.toFixed(2)}${
          grade.scoreRange.min === grade.scoreRange.max ? '' : `-${grade.scoreRange.max.toFixed(2)}`
        } / 100`
  return `# Component API scorecard\n\n**Component:** ${audit.component} · **Active grade:** ${score} · **Status:** ${grade.status}\n\n${audit.sourceSha}`
}

function report(audit) {
  return validateReportInput({auditJson: JSON.stringify(audit)})
}

function makeFakeApi({failFirstLink = false} = {}) {
  const issues = []
  const comments = []
  const links = new Map()
  const artifacts = new Map()
  let nextNumber = 100
  let nextArtifact = 1
  let linkFailed = false
  const copy = issue => ({...issue})
  const api = {
    async getLabel() {
      return {name: 'component-api-grade'}
    },
    async createLabel() {},
    async listManagedIssues() {
      return issues.map(copy)
    },
    async listSubIssueIds(parent) {
      return [...(links.get(parent) ?? [])]
    },
    async createIssue(issue) {
      const number = nextNumber++
      const created = {...issue, id: number * 10, number, state: 'open', html_url: `${repoUrl}/issues/${number}`}
      issues.push(created)
      return copy(created)
    },
    async updateIssue(number, update) {
      const issue = issues.find(item => item.number === number)
      Object.assign(issue, update)
      return copy(issue)
    },
    async addComment(number, body) {
      comments.push({number, body})
    },
    async addSubIssue(parent, id) {
      if (failFirstLink && !linkFailed) {
        linkFailed = true
        throw new Error('simulated sub-issue failure')
      }
      const set = links.get(parent) ?? new Set()
      set.add(id)
      links.set(parent, set)
    },
    async listIssueArtifacts(number) {
      return (artifacts.get(number) ?? []).map(copy)
    },
    async createIssueArtifact(number, artifact) {
      const list = artifacts.get(number) ?? []
      list.push({...artifact, number: nextArtifact++})
      artifacts.set(number, list)
    },
    async updateIssueArtifact(number, artifactNumber, update) {
      Object.assign(
        artifacts.get(number).find(item => item.number === artifactNumber),
        update,
      )
    },
  }
  return {api, issues, comments, links, artifacts}
}

function componentIssue(fake, component = 'TestComponent') {
  return fake.issues.find(issue => issue.body.includes(componentIssueStrategy.marker(componentSlug(component))))
}

test('validates the audit and, when given, its scorecard', () => {
  const audit = createAudit()
  assert.equal(report(audit).grade.status, calculateAudit(audit).status)
  assert.doesNotThrow(() =>
    validateReportInput({auditJson: JSON.stringify(audit), scorecardMarkdown: createScorecard(audit)}),
  )
  assert.throws(
    () =>
      validateReportInput({
        auditJson: JSON.stringify(audit),
        scorecardMarkdown: createScorecard(audit).replace('100.00', '90.00'),
      }),
    /Scorecard grade must match/,
  )
  assert.throws(
    () =>
      validateReportInput({
        auditJson: JSON.stringify(audit),
        scorecardMarkdown: createScorecard({...audit, component: 'Other'}),
      }),
    /component must match/,
  )
  const wrapped = {auditedSourceSha: '0'.repeat(40), audits: [audit]}
  assert.throws(() => validateReportInput({auditJson: JSON.stringify(wrapped)}), /source SHA must match/)
})

test('summarizes one to-fix line per finding and keeps candidates optional', () => {
  const audit = createAudit()
  setGap(audit, 'PART-01', 'F-1')
  const covered = audit.checks.find(row => row.id === 'PART-DOCS')
  covered.verdict = 'COVERED'
  covered.findingId = 'F-1'
  audit.contractFindings.push({
    ...createFinding({id: 'D-1', checkId: 'MIG-01', section: checks['MIG-01'].section, severity: 'BLOCK'}),
    classification: 'DEFECT',
  })
  setGap(audit, candidateId, 'C-1', {candidate: true})
  const asRow = audit.checks.find(row => row.id === 'PART-AS')
  asRow.verdict = 'NOT MEASURED'
  asRow.reason = 'No render test ran'

  const summary = summarizeAudit(audit)
  assert.deepEqual(
    summary.toFix.map(item => [item.kind, item.checkIds]),
    [
      ['defect', ['MIG-01']],
      ['gap', ['PART-01', 'PART-DOCS']],
    ],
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
  setGap(clean, candidateId, 'C-1', {candidate: true})
  assert.equal(summarizeAudit(clean).done, true)
})

test('creates the tracking issue and a linked component sub-issue with a checklist', async () => {
  const audit = createAudit()
  setGap(audit, 'MERGE-REF', 'F-1')
  const fake = makeFakeApi()
  await syncComponentHealth({reports: [report(audit)], api: fake.api, run: run(1), repoUrl})

  const tracking = fake.issues.find(issue => issue.body.includes(trackingMarker))
  const component = componentIssue(fake)
  assert.equal(tracking.title, 'Component API health')
  assert.equal(component.title, 'TestComponent API health')
  assert.equal(component.state, 'open')
  assert.ok(
    component.body.includes(
      [
        `- [ ] **[\`MERGE-REF\`](${rubricUrl(sourceSha, 'check-merge-ref')})** · [FIX](${rubricUrl(sourceSha, 'severity-fix')})`,
        '  - **Gap:** Finding F-1.',
        `  - **Rule:** [${checkReferences(sourceSha)['MERGE-REF'].rule.replace(/[[\]]/g, '\\$&')}](${checkReferences(sourceSha)['MERGE-REF'].sources[0].url})`,
        `  - **Evidence:** [\`TestComponent.tsx:10-12\`](${repoUrl}/blob/${sourceSha}/packages/react/src/TestComponent.tsx#L10-L12)`,
        '  - **Fix:** Add the requirement while preserving existing props.',
      ].join('\n'),
    ),
  )
  assert.match(tracking.body, /\| TestComponent \| .+ \| Conclusive \| 1 \| 0 \| 0 \| #100 \|/)
  assert.deepEqual([...fake.links.get(tracking.number)], [component.id])
  assert.equal(fake.comments.length, 0)
})

test('a new run refreshes the same issue and records the previous result once', async () => {
  const fake = makeFakeApi()
  const first = createAudit()
  setGap(first, 'MERGE-REF', 'F-1')
  await syncComponentHealth({reports: [report(first)], api: fake.api, run: run(1), repoUrl})
  const previousScore = readIssueState(componentIssue(fake)).score

  const second = createAudit()
  setGap(second, 'MERGE-REF', 'F-1')
  setGap(second, 'PART-AS', 'F-2')
  await syncComponentHealth({reports: [report(second)], api: fake.api, run: run(2), repoUrl})
  await syncComponentHealth({reports: [report(second)], api: fake.api, run: run(2), repoUrl})

  assert.equal(fake.issues.length, 2)
  assert.equal(fake.comments.length, 1)
  assert.match(
    fake.comments[0].body,
    new RegExp(`^Previous result: \\*\\*${previousScore.replace(/[()/.]/g, '\\$&')}\\*\\*`),
  )
  assert.match(fake.comments[0].body, /1 to fix/)
  assert.match(fake.comments[0].body, /\[run 1\]/)
  assert.equal(readIssueState(componentIssue(fake)).toFix, 2)
  assert.equal(fake.links.get(101).size, 1)
})

test('closes the sub-issue when nothing is left to fix and reopens it on a new gap', async () => {
  const fake = makeFakeApi()
  const gap = createAudit()
  setGap(gap, 'MERGE-REF', 'F-1')
  await syncComponentHealth({reports: [report(gap)], api: fake.api, run: run(1), repoUrl})

  await syncComponentHealth({reports: [report(createAudit())], api: fake.api, run: run(2), repoUrl})
  assert.equal(componentIssue(fake).state, 'closed')
  assert.equal(componentIssue(fake).state_reason, 'completed')
  assert.match(componentIssue(fake).body, /Nothing left to fix/)
  assert.match(fake.issues.find(issue => issue.body.includes(trackingMarker)).body, /#100 \(done\)/)

  await syncComponentHealth({reports: [report(gap)], api: fake.api, run: run(3), repoUrl})
  assert.equal(componentIssue(fake).state, 'open')
})

test('attaches run details as issue artifacts and replaces them by name on the next run', async () => {
  const fake = makeFakeApi()
  const audit = createAudit()
  setGap(audit, 'MERGE-REF', 'F-1')
  const first = validateReportInput({auditJson: JSON.stringify(audit), scorecardMarkdown: createScorecard(audit)})
  await syncComponentHealth({reports: [first], api: fake.api, run: run(1), repoUrl})
  await syncComponentHealth({reports: [report(createAudit())], api: fake.api, run: run(2), repoUrl})

  const attached = fake.artifacts.get(componentIssue(fake).number)
  assert.deepEqual(
    attached.map(item => [item.type, item.name]),
    [
      ['generic', 'Check results'],
      ['generic', 'Scorecard'],
      ['generic', 'Audit JSON'],
      ['link', 'Latest workflow run'],
    ],
  )
  assert.equal(attached.find(item => item.name === 'Latest workflow run').body, run(2).url)
  assert.match(
    attached.find(item => item.name === 'Check results').body,
    /\| \[`MERGE-REF`\]\(.+#check-merge-ref\) \| .* \| PASS \|/,
  )
  assert.doesNotMatch(componentIssue(fake).body, /<details>/)
})

test('a component with missing evidence stays open', async () => {
  const audit = createAudit()
  const row = audit.checks.find(item => item.id === 'MIG-01')
  row.verdict = 'NOT MEASURED'
  row.reason = 'Tests did not run'
  const fake = makeFakeApi()
  await syncComponentHealth({reports: [report(audit)], api: fake.api, run: run(1), repoUrl})
  assert.equal(componentIssue(fake).state, 'open')
  assert.match(componentIssue(fake).body, /- \*\*\[`MIG-01`\]\(.+#check-mig-01\)\*\* not measured: Tests did not run\./)
})

test('a retry after a sub-issue failure reuses the created issues', async () => {
  const fake = makeFakeApi({failFirstLink: true})
  const reports = [report(createAudit('Alpha')), report(createAudit('Beta'))]
  await assert.rejects(
    syncComponentHealth({reports, api: fake.api, run: run(1), repoUrl}),
    /simulated sub-issue failure/,
  )
  await syncComponentHealth({reports, api: fake.api, run: run(1), repoUrl})
  assert.equal(fake.issues.length, 3)
  const tracking = fake.issues.find(issue => issue.body.includes(trackingMarker))
  assert.equal(fake.links.get(tracking.number).size, 2)
  assert.match(tracking.body, /\| Alpha \|[\s\S]*\| Beta \|/)
})

test('dry run reads existing issues and records writes without sending them', async () => {
  const fake = makeFakeApi()
  const audit = createAudit()
  setGap(audit, 'MERGE-REF', 'F-1')
  await syncComponentHealth({reports: [report(audit)], api: fake.api, run: run(1), repoUrl})
  const before = JSON.stringify(fake.issues)

  const readOnly = {
    getLabel: fake.api.getLabel,
    listManagedIssues: fake.api.listManagedIssues,
    listSubIssueIds: fake.api.listSubIssueIds,
    listIssueArtifacts: fake.api.listIssueArtifacts,
  }
  const dryRun = createDryRunApi(readOnly)
  await syncComponentHealth({reports: [report(createAudit())], api: dryRun, run: run(2), repoUrl})

  assert.equal(JSON.stringify(fake.issues), before)
  assert.equal(fake.comments.length, 0)
  assert.deepEqual(
    dryRun.operations.map(operation => operation.type),
    ['add-comment', 'update-issue', 'update-artifact', 'update-artifact', 'update-artifact', 'update-issue'],
  )
  const plan = renderDryRunPlan(dryRun.operations)
  assert.match(plan, /No issues were changed\. 6 planned operations\./)
  assert.match(plan, /Replace artifact "Check results" on issue #100/)
  assert.match(plan, /Update issue #100: TestComponent API health and close it/)

  const empty = createDryRunApi()
  await syncComponentHealth({reports: [report(createAudit())], api: empty, run: run(3), repoUrl})
  assert.deepEqual(
    empty.operations.map(operation => operation.type),
    [
      'create-label',
      'create-issue',
      'update-issue',
      'create-artifact',
      'create-artifact',
      'create-artifact',
      'create-issue',
      'add-sub-issue',
    ],
  )
})

test('rejects audits outside the requested components or checked-out commit', () => {
  const validated = report(createAudit('Button'))
  assert.doesNotThrow(() => checkReportScope(validated, {allowedSlugs: new Set([componentSlug('Button')]), sourceSha}))
  assert.throws(
    () => checkReportScope(validated, {allowedSlugs: new Set([componentSlug('Dialog')])}),
    /not in the requested component list/,
  )
  assert.throws(() => checkReportScope(validated, {sourceSha: '0'.repeat(40)}), /expected 0{40}/)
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

test('an invalid audit makes no API calls', async () => {
  const calls = []
  const api = new Proxy({}, {get: (_, name) => async () => calls.push(name)})
  const audit = createAudit()
  audit.checks.pop()
  await assert.rejects(
    syncComponentHealth({reports: [{audit, grade: null, slug: 'x'}], api, run: run(1), repoUrl}),
    /exactly one row/,
  )
  assert.deepEqual(calls, [])
})

test('links markdown evidence in plain view so line anchors work', async () => {
  const audit = createAudit()
  const finding = setGap(audit, 'PART-DOCS', 'F-1')
  finding.citations = [
    {path: 'contributor-docs/adrs/adr-026-parts-based-composition.md', line: '110-117', sha: sourceSha},
  ]
  const fake = makeFakeApi()
  await syncComponentHealth({reports: [report(audit)], api: fake.api, run: run(1), repoUrl})
  assert.match(componentIssue(fake).body, /adr-026-parts-based-composition\.md\?plain=1#L110-L117\)/)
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

test('the GitHub API client links sub-issues by issue ID', async () => {
  const requests = []
  const api = createGitHubApi({
    apiUrl: 'https://api.github.com',
    repository: 'primer/react',
    token: 'test-token',
    fetchImpl: async (url, options) => {
      requests.push({url, options})
      return new Response('{}', {status: 201})
    },
  })
  await api.addSubIssue(10, 20)
  assert.equal(requests[0].url, 'https://api.github.com/repos/primer/react/issues/10/sub_issues')
  assert.deepEqual(JSON.parse(requests[0].options.body), {sub_issue_id: 20})
})
