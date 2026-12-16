import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'
import {isIntegrationRelevant} from './integration-tests-relevant-files.mjs'

const workflow = name => readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')

function getScript(name, step) {
  const contents = workflow(name).split(`- name: ${step}\n`)[1]
  assert.ok(contents, `Missing workflow step: ${step}`)
  const match = contents.match(/script: \|\n((?: {12}.*\n?|\n)*)/)
  assert.ok(match, `Missing script in step: ${step}`)
  return match[1].replace(/^ {12}/gm, '')
}

test('recommends runtime, styles, exports, types and build inputs', () => {
  for (const path of [
    'src/Button/Button.tsx',
    'src/Button/ButtonBase.module.css',
    'src/index.ts',
    'src/experimental/index.ts',
    'src/deprecated/index.ts',
    'src/next/index.ts',
    'src/hooks/useFocusTrap.ts',
    'src/utils/test-helpers.tsx',
    'src/utils/react-compiler-runtime.ts',
    'src/types.ts',
    '@types/focus-visible/index.d.ts',
    'package.json',
    'rolldown.config.ts',
    'tsconfig.build.json',
    'babel.config.cjs',
    'script/build',
    'script/react-compiler.mjs',
    'script/components-json/build.ts',
    'script/hooks-json/build.ts',
  ]) {
    assert.equal(isIntegrationRelevant(`packages/react/${path}`), true, path)
  }
})

test('does not recommend unpublished source, tooling or other workspaces', () => {
  for (const path of [
    'packages/react/src/Button/Button.test.tsx',
    'packages/react/src/Button/Button.spec.ts',
    'packages/react/src/Button/Button.test.tsx.snap',
    'packages/react/src/Button/__snapshots__/Button.test.tsx.snap',
    'packages/react/src/internal/hooks/__tests__/useFocus.test.tsx',
    'packages/react/src/Button/Button.stories.tsx',
    'packages/react/src/Button/Button.features.stories.tsx',
    'packages/react/src/Button/Button.features.stories.module.css',
    'packages/react/src/Button/Button.dev.module.css',
    'packages/react/src/Button/Button.figma.tsx',
    'packages/react/src/Button/Button.docs.json',
    'packages/react/src/hooks/useFocusTrap.hookDocs.json',
    'packages/react/src/Button/README.md',
    'packages/react/src/utils/testing.tsx',
    'packages/react/src/utils/testing/profiler.tsx',
    'packages/react/src/utils/test-deprecations.tsx',
    'packages/react/src/utils/test-matchers.tsx',
    'packages/react/src/utils/story-helpers.ts',
    'packages/react/src/utils/form-story-helpers.tsx',
    'packages/react/src/Timeline/internal/timelineStoryHelpers.module.css',
    'packages/react/src/ToggleSwitch/ToggleSwitchStoryWrapper.tsx',
    'packages/react/src/ToggleSwitch/ToggleSwitchStoryWrapper.module.css',
    'packages/react/src/utils/StressTest.tsx',
    'packages/react/src/utils/StressTest.module.css',
    'packages/react/src/stories/Icons.stories.tsx',
    'packages/react/.storybook/preview.tsx',
    'packages/react/config/vitest.ts',
    'packages/react/script/lint-react-compiler.ts',
    'packages/react/vitest.config.browser.mts',
    'packages/react/CHANGELOG.md',
    'packages/react/figma.config.json',
    'packages/styled-react/src/Button.tsx',
    'packages/react-tailwind/src/index.ts',
    'e2e/components.test.ts',
    '.github/workflows/ci.yml',
    'package-lock.json',
  ]) {
    assert.equal(isIntegrationRelevant(path), false, path)
  }
})

test('CLI filters mixed diffs and handles empty input', () => {
  for (const [input, expected] of [
    ['', ''],
    ['packages/react/README.md\n', ''],
    [
      'packages/react/src/Button/Button.test.tsx\npackages/react/src/Button/Button.tsx\npackages/react/script/build\n',
      'packages/react/src/Button/Button.tsx\npackages/react/script/build\n',
    ],
  ]) {
    const result = spawnSync(process.execPath, ['script/integration-tests-relevant-files.mjs'], {
      input,
      encoding: 'utf8',
    })
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, expected)
  }
})

const statusScript = getScript('status-checks', 'Report status checks for pull request')
const recommendScript = getScript('recommend-integration-tests', 'Update integration labels')
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor

test('serializes status reconciliation for events on the same head', () => {
  assert.match(
    workflow('status-checks'),
    /concurrency:\n  group: status-checks-\$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.event\.workflow_run\.head_sha \|\| github\.event\.merge_group\.head_sha \|\| github\.event\.issue\.number \|\| github\.run_id \}\}\n  cancel-in-progress: false/,
  )
})

async function reportStatuses({
  labels = [],
  statuses = [],
  event = 'pull_request_target',
  stale = false,
  state = 'open',
} = {}) {
  const writes = []
  const pr = {
    state,
    number: 1,
    head: {sha: stale ? 'new-head' : 'head'},
    labels: labels.map(name => ({name})),
    html_url: 'https://github.com/primer/react/pull/1',
  }
  const github = {
    rest: {
      pulls: {
        get: async () => ({data: pr}),
        list: 'list-pulls',
      },
      repos: {
        listCommitStatusesForRef: 'list-statuses',
        createCommitStatus: async status => writes.push(status),
      },
    },
    paginate: async (method, args) => {
      if (method === 'list-pulls') {
        assert.equal(args.head, 'primer:branch')
        return [pr]
      }
      assert.equal(method, 'list-statuses')
      assert.equal(args.ref, 'head')
      return statuses
    },
  }
  const context = {
    repo: {owner: 'primer', repo: 'react'},
    eventName: event,
    payload: {
      pull_request: {number: 1, head: {sha: 'head'}},
      workflow_run: {head_sha: 'head', head_branch: 'branch', head_repository: {owner: {login: 'primer'}}},
    },
  }
  await new AsyncFunction('github', 'context', statusScript)(github, context)
  return writes
}

test('absent recommendation reports all required statuses as successful', async () => {
  for (const event of ['pull_request_target', 'workflow_run']) {
    const writes = await reportStatuses({event, labels: ['integration-tests: failing']})
    assert.deepEqual(
      writes.map(status => [status.context, status.state, status.description]),
      [
        ['github-ui / ci', 'success', 'Not required'],
        ['github-ui / projects', 'success', 'Not required'],
        ['github-ui / vrt', 'success', 'Not required'],
      ],
    )
  }
})

test('recommendation makes checks pending, including after an automatic label change', async () => {
  for (const event of ['pull_request_target', 'workflow_run']) {
    const writes = await reportStatuses({
      event,
      labels: ['integration-tests: recommended'],
      statuses: [{context: 'github-ui / ci', state: 'success', description: 'Not required'}],
    })
    assert.equal(writes.length, 3)
    assert.ok(writes.every(status => status.state === 'pending'))
  }
})

test('manual skip takes precedence over recommendation', async () => {
  const writes = await reportStatuses({
    labels: ['integration-tests: recommended', 'integration-tests: skipped manually'],
  })
  assert.equal(writes.length, 3)
  assert.ok(writes.every(status => status.state === 'success' && status.description === 'Skipped'))
})

test('real integration results and explicit overrides are not reset', async () => {
  const writes = await reportStatuses({
    labels: ['integration-tests: recommended'],
    statuses: [
      {context: 'github-ui / ci', state: 'failure', description: 'Integration failed'},
      {context: 'github-ui / ci', state: 'success', description: 'Not required'},
      {context: 'github-ui / projects', state: 'success', description: 'Integration passed'},
      {context: 'github-ui / vrt', state: 'success', description: 'Manual override'},
    ],
  })
  assert.deepEqual(writes, [])
})

test('removing a skip label restores pending checks when still recommended', async () => {
  const writes = await reportStatuses({
    labels: ['integration-tests: recommended'],
    statuses: [{context: 'github-ui / ci', state: 'success', description: 'Skipped'}],
  })
  assert.equal(writes.length, 3)
  assert.ok(writes.every(status => status.state === 'pending'))
})

test('outdated events and closed pull requests do not update statuses', async () => {
  for (const event of ['pull_request_target', 'workflow_run']) {
    assert.deepEqual(await reportStatuses({event, stale: true}), [])
    assert.deepEqual(await reportStatuses({event, state: 'closed'}), [])
  }
})

async function updateLabels(recommended, labels, {currentSha = 'head', state = 'open'} = {}) {
  const writes = []
  const github = {
    rest: {
      pulls: {
        get: async () => ({data: {state, head: {sha: currentSha}}}),
      },
      issues: {
        listLabelsOnIssue: 'list-labels',
        removeLabel: async args => writes.push(['remove', args.name]),
        addLabels: async args => writes.push(['add', ...args.labels]),
        createComment: async () => writes.push(['comment']),
      },
    },
    paginate: async () => labels.map(name => ({name})),
  }
  const context = {
    repo: {owner: 'primer', repo: 'react'},
    issue: {number: 1},
    payload: {pull_request: {head: {sha: 'head'}}},
  }
  await new AsyncFunction('github', 'context', 'process', recommendScript)(github, context, {
    env: {RECOMMENDED: String(recommended)},
  })
  return writes
}

test('reverting published changes removes an existing recommendation', async () => {
  assert.deepEqual(await updateLabels(false, ['integration-tests: recommended']), [
    ['remove', 'integration-tests: recommended'],
  ])
  assert.deepEqual(await updateLabels(false, []), [])
})

test('outdated or closed pull request runs do not update labels', async () => {
  assert.deepEqual(await updateLabels(false, ['integration-tests: recommended'], {currentSha: 'new-head'}), [])
  assert.deepEqual(await updateLabels(true, [], {state: 'closed'}), [])
})

test('published changes recommend tests without overriding manual skips', async () => {
  assert.deepEqual(await updateLabels(true, []), [['add', 'integration-tests: recommended'], ['comment']])
  assert.deepEqual(await updateLabels(true, ['integration-tests: skipped manually']), [
    ['add', 'integration-tests: recommended'],
  ])
  assert.deepEqual(await updateLabels(true, ['integration-tests: recommended']), [])
  assert.deepEqual(await updateLabels(true, ['integration-tests: recommended', 'integration-tests: passing']), [
    ['comment'],
  ])
})

test('synthetic status successes are not treated as passing integration results', () => {
  const match = workflow('integration-result').match(/if: >-\n([\s\S]*?)    runs-on:/)
  assert.ok(match)
  const condition = new Function('github', 'startsWith', 'contains', 'fromJSON', `return ${match[1]}`)
  for (const [description, expected] of [
    ['Not required', false],
    ['Skipped', false],
    ['Manual override', false],
    ['Integration passed', true],
  ]) {
    assert.equal(
      condition(
        {event: {context: 'github-ui / ci', state: 'success', description}},
        (value, prefix) => value.startsWith(prefix),
        (values, value) => values.includes(value),
        JSON.parse,
      ),
      expected,
    )
  }
})
