import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {afterEach, test} from 'node:test'
import {selectTests} from './select-e2e-tests.ts'
import {readSelection} from '../e2e/test-helpers/selection.ts'

const temporaryDirectories: string[] = []
afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) fs.rmSync(directory, {recursive: true, force: true})
})

const prefix = 'packages/react/src/'
const a = 'e2e/components/A.test.ts'
const b = 'e2e/components/B.test.ts'
const axe = 'e2e/components/Axe.test.ts'
const stories = [
  {id: 'components-a--default', filename: `${prefix}A/A.stories.tsx`},
  {id: 'components-b--default', filename: `${prefix}B/B.stories.tsx`},
]

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'primer-e2e-selection-'))
  temporaryDirectories.push(root)
  function write(filename: string, contents: string) {
    const target = path.join(root, filename)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, contents)
  }
  write('packages/react/.storybook/preview.jsx', `export default {}`)
  write(`${prefix}A/A.stories.tsx`, `import './A'`)
  write(`${prefix}A/A.tsx`, `import {shared} from '../shared'; export const A = shared`)
  write(`${prefix}shared.ts`, `export {shared} from './nested'`)
  write(`${prefix}nested.ts`, `import './shared'; export const shared = 'shared'`)
  write(`${prefix}B/B.stories.tsx`, `export const B = 'unrelated'`)
  write('e2e/test-helpers/storybook.ts', 'export declare function visit(page: unknown, options: {id: string}): void')
  write(
    a,
    `import {visit} from '../test-helpers/storybook'
     const stories = [{id: 'components-a--default'}] as const
     for (const story of stories) visit(null, {id: story.id})`,
  )
  write(
    b,
    `import {visit} from '../test-helpers/storybook'
     const storyId = 'components-b--default'
     visit(null, {id: storyId})`,
  )
  write(axe, '')
  function select(filenames: string[], status = 'M') {
    return selectTests(
      root,
      filenames.map(filename => ({filename, status})),
      stories,
      [a, b, axe],
    )
  }
  return {root, write, select}
}

test('follows transitive re-exports and cycles, omitting unrelated test files and AAT stories', () => {
  const {select} = fixture()
  const selection = select([`${prefix}nested.ts`])
  assert.deepEqual(selection?.files, [a, axe])
  assert.deepEqual(selection?.stories, ['components-a--default'])
})

test('a shared dependency selects every consuming story, irrespective of test filenames', () => {
  const {write, select} = fixture()
  write(`${prefix}B/B.stories.tsx`, `import '../nested'`)
  const selection = select([`${prefix}nested.ts`])
  assert.deepEqual(selection?.files, [a, axe, b])
  assert.deepEqual(selection?.stories, ['components-a--default', 'components-b--default'])
})

test('preview decorator dependencies affect every story, including indirect imports', () => {
  const {write, select} = fixture()
  write('packages/react/.storybook/preview.jsx', `import '../src/shared'`)
  assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default', 'components-b--default'])
})

test('build-time Vite environment flags do not create an unknown source dependency', () => {
  const {write, select} = fixture()
  write('packages/react/.storybook/preview.jsx', `export const flag = import.meta.env.VITE_FLAG`)
  assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default'])
})

test('changed or newly added E2E files always run, even without source changes', () => {
  const {select} = fixture()
  for (const status of ['M', 'A']) {
    assert.deepEqual(select([b], status)?.files, [b])
    assert.deepEqual(select([b], status)?.stories, [])
  }
  const mixed = select([b, `${prefix}nested.ts`])
  assert.deepEqual(mixed?.files, [a, axe, b])
  assert.deepEqual(select([axe])?.stories, ['components-a--default', 'components-b--default'])
})

test('a changed test file also selects tests importing it through an intermediate helper', () => {
  const {write, select} = fixture()
  write('e2e/test-helpers/shared.ts', `import '../components/A.test'`)
  write(b, `import '../test-helpers/shared'`)
  assert.deepEqual(select([a])?.files, [a, b])
})

test('configuration, helpers, assets and dependency changes require the full suite', () => {
  const {select} = fixture()
  for (const filename of [
    'playwright.config.ts',
    'package-lock.json',
    'packages/react/.storybook/preview.jsx',
    'packages/react/static/image.png',
    'packages/react/.storybook/storybook.css',
    `${prefix}A/A.docs.json`,
    'e2e/test-helpers/themes.ts',
    'script/select-e2e-tests.ts',
  ]) {
    assert.equal(select([filename]), undefined, filename)
  }
})

test('added, deleted and renamed source files require the full suite', () => {
  const {select} = fixture()
  for (const status of ['A', 'D', 'R100', 'T']) {
    assert.equal(select([`${prefix}nested.ts`], status), undefined, status)
  }
})

test('an empty diff does not select browser tests; unrecognized files still require the full suite', () => {
  const {select} = fixture()
  const selection = select([])
  assert.deepEqual(selection?.files, [])
  assert.deepEqual(selection?.stories, [])
  assert.equal(select(['README.md']), undefined)
})

test('CSS modules select their consumers, not their declaration files or unrelated stories', () => {
  const {write, select} = fixture()
  write(`${prefix}A/A.tsx`, `import classes from './A.module.css'; export const A = classes.a`)
  write(`${prefix}A/A.module.css`, `.a {color: red}`)
  write(`${prefix}A/A.module.css.d.ts`, `declare const classes: {a: string}; export default classes`)
  assert.deepEqual(select([`${prefix}A/A.module.css`])?.files, [a, axe])
})

test('embedded CSS data URLs do not introduce dependencies on other files', () => {
  const {write, select} = fixture()
  write(`${prefix}B/B.stories.tsx`, `import './B.module.css'`)
  write(`${prefix}B/B.module.css`, `.b {mask-image: url('data:image/svg+xml;base64,abc=')}`)
  assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default'])
})

test('CSS import, composition and asset dependencies retain their consuming stories', () => {
  const {write, select} = fixture()
  write(`${prefix}B/B.stories.tsx`, `import './B.module.css'`)
  for (const css of [
    '@import "./shared.css";',
    '.b { composes: shared from "./shared.module.css"; }',
    '.b { background: url("./image.png"); }',
  ]) {
    write(`${prefix}B/B.module.css`, css)
    assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default', 'components-b--default'])
  }
})

test('literal dynamic imports are traced', () => {
  const {write, select} = fixture()
  write(`${prefix}A/A.stories.tsx`, `export const A = () => import('../nested')`)
  assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default'])
})

test('computed imports and unresolved local imports cannot exclude a consuming story', () => {
  const {write, select} = fixture()
  for (const contents of [
    `const name = './unknown'; export const B = () => import(name)`,
    `import './missing'`,
    `const files = import.meta.glob('./*.tsx')`,
  ]) {
    write(`${prefix}B/B.stories.tsx`, contents)
    assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default', 'components-b--default'])
  }
})

test('unresolved workspace entry points cannot hide cross-workspace consumers', () => {
  const {write, select} = fixture()
  write(`${prefix}B/B.stories.tsx`, `import {Button} from '@primer/react'`)
  assert.deepEqual(select([`${prefix}nested.ts`])?.stories, ['components-a--default', 'components-b--default'])
})

test('widened, computed or unknown story IDs retain the whole VRT file', () => {
  const {write, select} = fixture()
  for (const contents of [
    `const stories = [{id: 'components-b--default'}]; for (const story of stories) visit(null, {id: story.id})`,
    `declare const id: string; visit(null, {id})`,
    `visit(null, {id: 'components-not-in-index--default'})`,
    `const id = 'components-b--default'; visit(null, {...{id}})`,
  ]) {
    write(b, `import {visit} from '../test-helpers/storybook'; ${contents}`)
    assert.deepEqual(select([`${prefix}nested.ts`])?.files, [a, axe, b], contents)
  }
})

test('custom navigation, imported helpers, and aliased visits retain the VRT file', () => {
  const {write, select} = fixture()
  for (const contents of [
    `declare const page: {goto(url: string): void}; page.goto('/iframe?id=components-b--default')`,
    `import {navigate} from '../test-helpers/custom'; navigate()`,
    `import {visit as navigate} from '../test-helpers/storybook'; navigate(null, {id: 'components-b--default'})`,
  ]) {
    write(b, contents)
    assert.deepEqual(select([`${prefix}nested.ts`])?.files, [a, axe, b])
  }
})

test('using visit as a value cannot conceal a second story behind a known direct visit', () => {
  const {write, select} = fixture()
  write(
    b,
    `import {visit} from '../test-helpers/storybook'
     const navigate = visit
     visit(null, {id: 'components-b--default'})
     navigate(null, {id: 'components-a--default'})`,
  )
  assert.deepEqual(select([`${prefix}nested.ts`])?.files, [a, axe, b])
})

test('literal unions include all visits, including another component in the same file', () => {
  const {write, select} = fixture()
  write(
    b,
    `import {visit} from '../test-helpers/storybook'
     const stories = [{id: 'components-a--default'}, {id: 'components-b--default'}] as const
     for (const {id} of stories) visit(null, {id})`,
  )
  assert.deepEqual(select([`${prefix}nested.ts`])?.files, [a, axe, b])
})

test('full-suite and failed CLI invocations replace stale selections', () => {
  const {root, write} = fixture()
  for (const args of [['--full'], ['--base', 'missing-revision']]) {
    write('.playwright/affected-e2e.json', JSON.stringify({files: [], stories: [], reason: 'stale'}))
    const result = spawnSync(process.execPath, [path.join(import.meta.dirname, 'select-e2e-tests.ts'), ...args], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    assert.equal(result.status, 0)
    assert.match(result.stdout + result.stderr, /Running the full E2E suite/)
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, '.playwright/affected-e2e.json'), 'utf8')), {
      fullSuite: true,
    })
  }
})

test('selection loading accepts empty selections and rejects invalid input so shards cannot disagree', t => {
  const {root, write} = fixture()
  const filename = path.join(root, '.playwright/affected-e2e.json')
  const previous = process.env.E2E_SELECTION
  t.after(() => {
    if (previous === undefined) delete process.env.E2E_SELECTION
    else process.env.E2E_SELECTION = previous
  })
  process.env.E2E_SELECTION = filename
  const selection = {files: [], stories: [], reason: 'docs only'}
  write('.playwright/affected-e2e.json', JSON.stringify(selection))
  assert.deepEqual(readSelection(), selection)
  write('.playwright/affected-e2e.json', JSON.stringify({fullSuite: true}))
  assert.equal(readSelection(), undefined)
  for (const contents of ['invalid json', '{"files": []}', '{"files": [0], "stories": [], "reason": "invalid"}']) {
    write('.playwright/affected-e2e.json', contents)
    assert.throws(() => readSelection())
  }
  fs.rmSync(filename)
  assert.throws(() => readSelection(), /ENOENT/)
})
