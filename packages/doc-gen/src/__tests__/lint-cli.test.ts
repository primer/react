import {spawnSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {expect, it} from 'vitest'

const repository = path.resolve(import.meta.dirname, '../../../..')
const docsPath = 'packages/react/src/Example/Example.docs.json'
const existing = `${docsPath}:Example:existing:missing-docs:`
const added = `${docsPath}:Example:newProp:missing-docs:`
const resolved = `${docsPath}:Example:removed:missing-docs:`

it.each([
  {name: 'reports new drift without rewriting the baseline', args: [], baseline: [existing], status: 1},
  {name: 'requires pruning resolved entries', args: [], baseline: [existing, added, resolved], status: 1},
  {
    name: 'prunes resolved entries without accepting new drift',
    args: ['--prune-baseline'],
    baseline: [existing, resolved],
    status: 1,
    saved: [existing],
  },
  {
    name: 'replaces the baseline with the current findings when requested',
    args: ['--update-baseline'],
    baseline: [existing, resolved],
    status: 0,
    saved: [existing, added],
  },
])('$name', ({args, baseline, status, saved = baseline}) => {
  const root = mkdtempSync(path.join(tmpdir(), 'primer-docs-lint-'))
  try {
    const script = path.join(root, 'script/lint-docs.mts')
    const baselinePath = path.join(root, 'script/docgen-baseline.json')
    const docsFile = path.join(root, docsPath)

    mkdirSync(path.dirname(script))
    mkdirSync(path.dirname(docsFile), {recursive: true})
    symlinkSync(path.join(repository, 'node_modules'), path.join(root, 'node_modules'), 'junction')
    copyFileSync(path.join(repository, 'script/lint-docs.mts'), script)
    writeFileSync(path.join(root, 'tsconfig.json'), JSON.stringify({compilerOptions: {types: [], noLib: true}}))
    writeFileSync(
      path.join(path.dirname(docsFile), 'Example.tsx'),
      'export function Example(_props: {existing: string; newProp: string}) { return null }\n',
    )
    writeFileSync(docsFile, JSON.stringify({name: 'Example', props: []}))
    writeFileSync(baselinePath, JSON.stringify(baseline))

    const result = spawnSync(process.execPath, [script, ...args], {cwd: root, encoding: 'utf8'})

    expect(result).toMatchObject({status})
    expect(JSON.parse(readFileSync(baselinePath, 'utf8'))).toEqual(saved)
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})
