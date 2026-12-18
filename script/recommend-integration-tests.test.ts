// @ts-nocheck: Migrated from JavaScript without changing its runtime behavior.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterAll, beforeAll, test} from 'vitest'
import {compileFunction} from 'node:vm'

const workflow = new URL('../.github/workflows/recommend-integration-tests.yml', import.meta.url)
const script = readFileSync(workflow, 'utf8').split('          script: |\n')[1]
const runWorkflow = compileFunction(`return (async () => {\n${script}\n})()`, ['github', 'context', 'require'], {
  filename: workflow.pathname,
})
const require = createRequire(import.meta.url)
const marker = '<!-- recommend-integration-tests.yml -->'
const bot = 'github-actions[bot]'
const recommended = 'integration-tests: recommended'
const passing = 'integration-tests: passing'

let repo
let base
let docsHead
let firstHead
let secondHead
let secondDocsHead

function git(...args) {
  return execFileSync('git', args, {cwd: repo, encoding: 'utf8'}).trim()
}

function commit(name, files) {
  for (const [path, content] of Object.entries(files)) writeFileSync(join(repo, 'packages/react', path), content)
  git('add', '--all')
  git('-c', 'commit.gpgsign=false', '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', name)
  return git('rev-parse', 'HEAD')
}

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'integration-reminder-'))
  mkdirSync(join(repo, 'packages/react'), {recursive: true})
  git('init', '-q')
  base = commit('Base', {'Button.tsx': 'original'})
  docsHead = commit('Docs and tests', {'README.md': 'docs', 'Button.docs.json': '{}', 'Button.test.tsx': 'test'})
  firstHead = commit('First source change', {'Button.tsx': 'first'})
  secondHead = commit('Second source change', {'Button.tsx': 'second'})
  secondDocsHead = commit('Story only', {'Button.stories.tsx': 'story'})
})

afterAll(() => {
  rmSync(repo, {recursive: true, force: true})
})

function comment(id, body = marker, login = bot) {
  return {id, body, user: {login}}
}

function mock({labels = [], comments = [], statuses = [], liveHead, headAfterLookup, failOnce} = {}) {
  let nextId = 1000
  const writes = []
  const pagesRead = []
  const issues = {
    listComments: async ({page, per_page: perPage}) => {
      if (failOnce === 'listComments') {
        failOnce = undefined
        throw new Error('lookup failed')
      }
      pagesRead.push(page)
      if (headAfterLookup) liveHead = headAfterLookup
      return [...comments].slice((page - 1) * perPage, page * perPage)
    },
    createComment: async ({body}) => {
      if (failOnce === 'createComment') {
        failOnce = undefined
        throw new Error('post failed')
      }
      const created = comment(nextId++, body)
      writes.push(['create', created.id])
      comments.push(created)
    },
    deleteComment: async ({comment_id: commentId}) => {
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
    addLabels: async ({labels: added}) => {
      writes.push(['label', ...added])
      labels.push(...added)
    },
  }
  return {
    writes,
    comments,
    pagesRead,
    run(head, baseSha = base) {
      const github = {
        rest: {
          issues,
          pulls: {
            get: async () => ({
              data: {state: 'open', head: {sha: liveHead ?? head}, labels: labels.map(name => ({name}))},
            }),
          },
          repos: {
            listCommitStatusesForRef: async ({ref}) => {
              assert.equal(ref, head)
              return statuses
            },
          },
        },
        async paginate(method, params) {
          const all = []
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
          // eslint-disable-next-line camelcase
          payload: {pull_request: {base: {sha: baseSha}, head: {sha: head}}},
        },
        name =>
          name === 'node:child_process'
            ? {execFileSync: (program, args, options) => execFileSync(program, args, {...options, cwd: repo})}
            : require(name),
      )
    },
  }
}

test('posts once per source revision, including when a reminder is already recommended', async () => {
  const api = mock()
  await api.run(docsHead)
  assert.deepEqual(api.writes, [])
  await api.run(firstHead)
  await api.run(secondHead)
  await api.run(secondHead)
  await api.run(secondDocsHead, firstHead)
  assert.deepEqual(api.writes, [
    ['create', 1000],
    ['label', recommended],
    ['create', 1001],
    ['delete', 1000],
  ])
  assert.equal(api.comments.length, 1)
  assert.equal(api.comments[0].id, 1001)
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
  assert.match(api.comments.at(-1).body, /since the last successful integration test/)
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
  for (const failOnce of ['listComments', 'createComment']) {
    const api = mock({comments: [comment(1)], failOnce})
    await assert.rejects(api.run(firstHead), /failed/)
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
  await assert.rejects(api.run(firstHead), /delete failed/)
  assert.deepEqual(api.writes, [['create', 1000]])
  await api.run(firstHead)
  assert.deepEqual(api.writes, [
    ['create', 1000],
    ['delete', 1],
    ['label', recommended],
  ])
})
