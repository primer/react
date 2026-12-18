import {execFileSync, spawnSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {afterAll, beforeAll, expect, it} from 'vitest'
import docGen from '../../package.json'

const repository = path.resolve(import.meta.dirname, '../../../..')
const docsPath = 'packages/react/src/Example/Example.docs.json'
const existing = `${docsPath}:Example:existing:missing-docs:`
const added = `${docsPath}:Example:newProp:missing-docs:`
const resolved = `${docsPath}:Example:removed:missing-docs:`

let root: string
let script: string
let baselinePath: string

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'primer-docs-lint-'))
  script = path.join(root, 'script/lint-docs.ts')
  baselinePath = path.join(root, 'script/docgen-baseline.json')
  const docsFile = path.join(root, docsPath)
  const docGenPackage = path.join(root, 'script/node_modules/@primer/doc-gen')

  mkdirSync(docGenPackage, {recursive: true})
  mkdirSync(path.dirname(docsFile), {recursive: true})
  symlinkSync(path.join(repository, 'node_modules'), path.join(root, 'node_modules'), 'junction')
  copyFileSync(path.join(repository, 'script/lint-docs.ts'), script)
  copyFileSync(path.join(repository, 'script/package.json'), path.join(root, 'script/package.json'))
  writeFileSync(path.join(root, 'tsconfig.json'), JSON.stringify({compilerOptions: {types: [], noLib: true}}))
  writeFileSync(
    path.join(path.dirname(docsFile), 'Example.tsx'),
    'export function Example(_props: {existing: string; newProp: string}) { return null }\n',
  )
  writeFileSync(docsFile, JSON.stringify({name: 'Example', props: []}))

  writeFileSync(path.join(docGenPackage, 'package.json'), JSON.stringify({exports: './index.mjs'}))
  const rolldown = fileURLToPath(new URL('./bin/cli.mjs', import.meta.resolve('rolldown/package.json')))
  execFileSync(process.execPath, [
    rolldown,
    path.join(repository, 'packages/doc-gen/src/index.ts'),
    ...Object.keys(docGen.dependencies).flatMap(dependency => ['--external', dependency]),
    '--platform',
    'node',
    '--format',
    'esm',
    '--no-codeSplitting',
    '--file',
    path.join(docGenPackage, 'index.mjs'),
  ])
})

afterAll(() => {
  if (root) {
    rmSync(root, {recursive: true, force: true})
  }
})

it.each([
  {
    name: 'reports new drift without rewriting the baseline',
    args: [],
    baseline: [existing],
    status: 1,
    diagnostic: added,
  },
  {
    name: 'requires pruning resolved entries',
    args: [],
    baseline: [existing, added, resolved],
    status: 1,
    diagnostic: '1 resolved docs lint exceptions.',
  },
  {
    name: 'prunes resolved entries without accepting new drift',
    args: ['--prune-baseline'],
    baseline: [existing, resolved],
    status: 1,
    saved: [existing],
    diagnostic: added,
  },
  {
    name: 'replaces the baseline with the current findings when requested',
    args: ['--update-baseline'],
    baseline: [existing, resolved],
    status: 0,
    saved: [existing, added],
  },
])('$name', ({args, baseline, status, saved = baseline, diagnostic}) => {
  writeFileSync(baselinePath, JSON.stringify(baseline))

  const result = spawnSync(process.execPath, [script, ...args], {cwd: root, encoding: 'utf8'})
  expect(result).toMatchObject({status})
  if (diagnostic) {
    expect(result.stderr).toContain(diagnostic)
  }
  expect(JSON.parse(readFileSync(baselinePath, 'utf8'))).toEqual(saved)
})
