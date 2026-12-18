import {execFileSync, spawnSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {expect, test} from 'vitest'

test('renames root scripts and their references without changing other script directories or generated workflows', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'primer-script-extensions-'))
  const tool = 'script/migrate-script-extensions.ts'
  try {
    execFileSync('git', ['init', '-q', root])
    for (const directory of ['script', 'packages/example/script', '.github/workflows']) {
      mkdirSync(path.join(root, directory), {recursive: true})
    }
    for (const file of [tool, 'script/package.json']) {
      copyFileSync(path.join(import.meta.dirname, '..', file), path.join(root, file))
    }
    const fixtures = {
      'script/example.mts': 'export const value = 1\n',
      'script/example.test.mjs': "import test from 'node:test'\nimport {value} from './example.mts'\n",
      'script/setup': '#!/usr/bin/env bash\n',
      'packages/example/script/example.mts': 'export const value = 2\n',
      '.github/workflows/example.lock.yml': 'run: node script/example.mts\n',
      'package.json': '{"scripts":{"example":"node script/example.mts"}}\n',
    }
    for (const [file, contents] of Object.entries(fixtures)) {
      writeFileSync(path.join(root, file), contents)
    }

    function run(mode: string) {
      return spawnSync(process.execPath, [tool, mode], {cwd: root, encoding: 'utf8'})
    }

    expect(run('--dry-run')).toMatchObject({
      status: 0,
      stdout: expect.stringContaining('script/example.mts -> script/example.ts'),
    })
    expect(readFileSync(path.join(root, 'script/example.mts'), 'utf8')).toBe(fixtures['script/example.mts'])
    expect(run('--check')).toMatchObject({status: 1})
    expect(run('--write')).toMatchObject({status: 0})
    expect(readFileSync(path.join(root, 'script/example.test.ts'), 'utf8')).toBe(
      "import {test} from 'vitest'\nimport {value} from './example.ts'\n",
    )
    expect(readFileSync(path.join(root, 'package.json'), 'utf8')).toContain('node script/example.ts')
    for (const file of [
      'script/setup',
      'packages/example/script/example.mts',
      '.github/workflows/example.lock.yml',
    ] as const) {
      expect(readFileSync(path.join(root, file), 'utf8')).toBe(fixtures[file])
    }
    expect(run('--check')).toMatchObject({status: 0, stdout: ''})
    expect(run('--write')).toMatchObject({status: 0, stdout: ''})
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})
