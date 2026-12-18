import {execFileSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {compileFunction} from 'node:vm'
import {afterAll, assert, beforeAll, expect, test} from 'vitest'
import {getSourceFingerprint, needsIntegrationTests} from './integration-tests.ts'

const workflow = new URL('../.github/workflows/recommend-integration-tests.yml', import.meta.url)
const script = readFileSync(workflow, 'utf8').split('          script: |\n')[1]
const runWorkflow = compileFunction(`return (async () => {\n${script}\n})()`, ['github', 'context', 'process'], {
  filename: workflow.pathname,
})
const marker = '<!-- recommend-integration-tests.yml -->'
const bot = 'github-actions[bot]'
const recommended = 'integration-tests: recommended'
const passing = 'integration-tests: passing'
const skipped = 'integration-tests: skipped'
const manifest = (devDependencies: Record<string, string>) =>
  JSON.stringify({name: '@primer/react', dependencies: {clsx: '1.0.0'}, devDependencies})
const rootManifest = (scripts: Record<string, string>, devDependencies: Record<string, string>) =>
  JSON.stringify({name: 'primer', workspaces: ['packages/*'], scripts, devDependencies})

interface Comment {
  id: number
  body: string
  user: {login: string}
}

interface Status {
  context: string
  state: string
  description?: string
}

interface MockOptions {
  labels?: Array<string>
  comments?: Array<Comment>
  statuses?: Array<Status>
  liveHead?: string
  headAfterLookup?: string
  failOnce?: 'listComments' | 'createComment' | 'deleteComment'
}

let repo: string
let base: string
let docsHead: string
let firstHead: string
let secondHead: string
let secondDocsHead: string
let tooling: {
  storybook: string
  rootTooling: string
  buildDependency: string
  buildPackage: string
  rootBuildDependency: string
  rootTsconfig: string
}

function git(...args: Array<string>): string {
  return execFileSync('git', args, {cwd: repo, encoding: 'utf8'}).trim()
}

function commitAt(directory: string, name: string, files: Record<string, string>): string {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, directory, path)), {recursive: true})
    writeFileSync(join(repo, directory, path), content)
  }
  git('add', '--all')
  git('-c', 'commit.gpgsign=false', '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', name)
  return git('rev-parse', 'HEAD')
}

function commit(name: string, files: Record<string, string>): string {
  return commitAt('packages/react', name, files)
}

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'integration-reminder-'))
  mkdirSync(join(repo, 'packages/react'), {recursive: true})
  git('init', '-q')
  commitAt('', 'Root', {'package.json': rootManifest({}, {storybook: '1.0.0', typescript: '1.0.0'})})
  base = commit('Base', {'Button.tsx': 'original', 'package.json': manifest({storybook: '1.0.0', rolldown: '1.0.0'})})
  docsHead = commit('Docs and tests', {'README.md': 'docs', 'Button.docs.json': '{}', 'Button.test.tsx': 'test'})
  firstHead = commit('First source change', {'Button.tsx': 'first'})
  secondHead = commit('Second source change', {'Button.tsx': 'second'})
  secondDocsHead = commit('Story only', {'Button.stories.tsx': 'story'})
  git('checkout', '-q', '-b', 'tooling', base)
  const storybook = commit('Storybook, tests, and docs', {
    '.storybook/main.ts': 'config',
    'vitest.config.mts': 'config',
    'src/Button/__fixtures__/Button.tsx': 'fixture',
    'src/Button/Button.figma.tsx': 'figma',
    'src/useButton.hookDocs.json': '{}',
    'package.json': manifest({
      storybook: '2.0.0',
      '@testing-library/react': '1.0.0',
      '@primer/doc-gen': '1.0.0',
      rolldown: '1.0.0',
    }),
  })
  const rootTooling = commitAt('', 'Root scripts and Storybook', {
    'package.json': rootManifest(
      {lint: 'eslint .'},
      {storybook: '2.0.0', 'eslint-plugin-storybook': '2.0.0', typescript: '1.0.0'},
    ),
  })
  const buildDependency = commit('Build dependency', {
    'package.json': manifest({
      storybook: '2.0.0',
      '@testing-library/react': '1.0.0',
      '@primer/doc-gen': '1.0.0',
      rolldown: '2.0.0',
    }),
  })
  const buildPackage = commitAt('packages/postcss-preset-primer', 'Build package', {'src/index.js': 'plugin'})
  const rootBuildDependency = commitAt('', 'Root build dependency', {
    'package.json': rootManifest(
      {lint: 'eslint .'},
      {storybook: '2.0.0', 'eslint-plugin-storybook': '2.0.0', typescript: '2.0.0'},
    ),
  })
  const rootTsconfig = commitAt('', 'Root tsconfig', {'tsconfig.base.json': '{"compilerOptions": {}}'})
  tooling = {
    storybook,
    rootTooling,
    buildDependency,
    buildPackage,
    rootBuildDependency,
    rootTsconfig,
  }
})

afterAll(() => rmSync(repo, {recursive: true, force: true}))

function comment(id: number, body = marker, login = bot): Comment {
  return {id, body, user: {login}}
}

function mock({labels = [], comments = [], statuses = [], liveHead, headAfterLookup, failOnce}: MockOptions = {}) {
  let nextId = 1000
  const writes: Array<Array<string | number>> = []
  const pagesRead: Array<number> = []
  const issues = {
    listComments: async ({page, per_page: perPage}: {page: number; per_page: number}) => {
      if (failOnce === 'listComments') {
        failOnce = undefined
        throw new Error('lookup failed')
      }
      pagesRead.push(page)
      if (headAfterLookup) liveHead = headAfterLookup
      return [...comments].slice((page - 1) * perPage, page * perPage)
    },
    createComment: async ({body}: {body: string}) => {
      if (failOnce === 'createComment') {
        failOnce = undefined
        throw new Error('post failed')
      }
      const created = comment(nextId++, body)
      writes.push(['create', created.id])
      comments.push(created)
    },
    deleteComment: async ({comment_id: commentId}: {comment_id: number}) => {
      if (failOnce === 'deleteComment') {
        failOnce = undefined
        throw new Error('delete failed')
      }
      writes.push(['delete', commentId])
      comments.splice(
        comments.findIndex(entry => entry.id === commentId),
        1,
      )
    },
    addLabels: async ({labels: added}: {labels: Array<string>}) => {
      writes.push(['label', ...added])
      labels.push(...added)
    },
    removeLabel: async ({name}: {name: string}) => {
      writes.push(['unlabel', name])
      labels.splice(labels.indexOf(name), 1)
    },
  }
  return {
    writes,
    comments,
    pagesRead,
    run(head: string, baseSha = base, baseRef = 'main') {
      const github = {
        rest: {
          issues,
          pulls: {
            get: async () => ({
              data: {state: 'open', head: {sha: liveHead ?? head}, labels: labels.map(name => ({name}))},
            }),
          },
          repos: {
            listCommitStatusesForRef: async ({ref}: {ref: string}) => {
              assert.strictEqual(ref, head)
              return statuses
            },
          },
        },
        async paginate<T>(
          method: (params: {page: number; per_page: number}) => Promise<Array<T>>,
          params: {per_page: number},
        ) {
          const all: Array<T> = []
          for (let page = 1; ; page++) {
            const batch = await method({...params, page})
            all.push(...batch)
            if (batch.length < params.per_page) return all
          }
        },
      }
      return runWorkflow(
        github,
        {
          repo: {owner: 'primer', repo: 'react'},
          issue: {number: 1},
          payload: {
            // eslint-disable-next-line camelcase
            repository: {default_branch: 'main'},
            // eslint-disable-next-line camelcase
            pull_request: {base: {sha: baseSha, ref: baseRef}, head: {sha: head}},
          },
        },
        {
          env: {
            RECOMMENDED: String(needsIntegrationTests({base: baseSha, head, cwd: repo})),
            FINGERPRINT: getSourceFingerprint({head, cwd: repo}),
          },
        },
      )
    },
  }
}

test('posts once per source revision, including when a reminder is already recommended', async () => {
  const api = mock()
  await api.run(docsHead)
  await api.run(docsHead)
  assert.deepEqual(api.writes, [['label', skipped]])
  await api.run(firstHead)
  await api.run(secondHead)
  await api.run(secondHead)
  await api.run(secondDocsHead, firstHead)
  assert.deepEqual(api.writes, [
    ['label', skipped],
    ['create', 1000],
    ['label', recommended],
    ['unlabel', skipped],
    ['create', 1001],
    ['delete', 1000],
  ])
  assert.strictEqual(api.comments.length, 1)
  assert.strictEqual(api.comments[0].id, 1001)
})

test('posts before deleting legacy reminders across pages and leaves unrelated comments alone', async () => {
  const unrelated = [
    comment(1, marker, 'contributor'),
    comment(2, `${marker} reminder`, 'other[bot]'),
    comment(3, `quoted ${marker}`),
    comment(4, '<!-- recommend-integration-tests.yml extra -->'),
    ...Array.from({length: 95}, (_, index) => comment(index + 5, 'unrelated')),
  ]
  const api = mock({labels: [passing], comments: [comment(100), ...unrelated, comment(101)]})
  await api.run(secondHead)
  assert.deepEqual(api.pagesRead, [1, 2])
  assert.deepEqual(api.writes, [
    ['create', 1000],
    ['delete', 100],
    ['delete', 101],
    ['label', recommended],
  ])
  assert.deepEqual(api.comments.slice(0, -1), unrelated)
  assert.match(api.comments.at(-1)?.body ?? '', /since the last successful integration test/)
})

test('skips stale runs, current-head integration results, and blocked labels', async () => {
  const stale = mock({liveHead: secondHead})
  await stale.run(firstHead)
  assert.deepEqual(stale.writes, [])
  const staleDuringLookup = mock({headAfterLookup: secondHead})
  await staleDuringLookup.run(firstHead)
  assert.deepEqual(staleDuringLookup.writes, [])
  const tested = mock({labels: [passing], statuses: [{context: 'github-ui/integration', state: 'success'}]})
  await tested.run(secondHead)
  assert.deepEqual(tested.writes, [])
  for (const label of ['integration-tests: failing', 'integration-tests: skipped manually']) {
    const blocked = mock({labels: [label, recommended]})
    await blocked.run(secondHead)
    assert.deepEqual(blocked.writes, [])
  }
})

test('still reminds when the current commit has no completed integration result', async () => {
  const api = mock({
    labels: [passing],
    statuses: [
      {context: 'github-ui/integration', state: 'pending'},
      {context: 'github-ui/integration', state: 'success'},
      {context: 'github-ui/ci', state: 'success'},
      {context: 'github-ui/other', state: 'success', description: 'Skipped'},
      {context: 'build', state: 'success'},
    ],
  })
  await api.run(secondHead)
  assert.deepEqual(api.writes, [
    ['create', 1000],
    ['label', recommended],
  ])
})

test('a failed lookup or post keeps older reminders and allows a retry', async () => {
  for (const failOnce of ['listComments', 'createComment'] as const) {
    const api = mock({comments: [comment(1)], failOnce})
    await expect(api.run(firstHead)).rejects.toThrow(/failed/)
    assert.deepEqual(api.writes, [])
    assert.deepEqual(api.comments, [comment(1)])
    await api.run(firstHead)
    assert.deepEqual(api.writes, [
      ['create', 1000],
      ['delete', 1],
      ['label', recommended],
    ])
  }
})

test('retries failed cleanup without another new-comment notification', async () => {
  const api = mock({comments: [comment(1)], failOnce: 'deleteComment'})
  await expect(api.run(firstHead)).rejects.toThrow(/delete failed/)
  assert.deepEqual(api.writes, [['create', 1000]])
  await api.run(firstHead)
  assert.deepEqual(api.writes, [
    ['create', 1000],
    ['delete', 1],
    ['label', recommended],
  ])
})

test('skips Storybook, test, and docs changes, including their devDependencies', async () => {
  const api = mock({labels: [recommended]})
  await api.run(tooling.storybook)
  await api.run(tooling.rootTooling)
  assert.deepEqual(api.writes, [
    ['unlabel', recommended],
    ['label', skipped],
  ])

  const build = mock()
  await build.run(tooling.buildDependency)
  assert.deepEqual(build.writes, [
    ['create', 1000],
    ['label', recommended],
  ])
})

test('counts build inputs outside packages/react', async () => {
  for (const [head, baseSha] of [
    [tooling.buildPackage, tooling.buildDependency],
    [tooling.rootBuildDependency, tooling.buildPackage],
    [tooling.rootTsconfig, tooling.rootBuildDependency],
  ]) {
    const api = mock()
    await api.run(head, baseSha)
    assert.deepEqual(api.writes, [
      ['create', 1000],
      ['label', recommended],
    ])
  }
})

test('only marks pull requests into the default branch as skipped', async () => {
  for (const label of [passing, 'integration-tests: skipped manually']) {
    const api = mock({labels: [label]})
    await api.run(docsHead)
    assert.deepEqual(api.writes, [])
  }
  const stacked = mock()
  await stacked.run(docsHead, base, 'feature')
  assert.deepEqual(stacked.writes, [])
})
