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
    for (const directory of ['script', 'packages/example/script', '.github/workflows', '.agents/skills/example']) {
      mkdirSync(path.join(root, directory), {recursive: true})
    }
    copyFileSync(path.join(import.meta.dirname, '..', tool), path.join(root, tool))
    const fixtures = {
      'script/example.mts': 'export const value = 1\n',
      'script/example.test.mjs': "import test from 'node:test'\nimport {value} from './example.mts'\n",
      'script/setup': '#!/usr/bin/env bash\n',
      'packages/example/script/example.mts': 'export const value = 2\n',
      'packages/example/package.json': '{"scripts":{"example":"node ./script/example.mts"}}\n',
      '.github/workflows/example.lock.yml': 'run: node script/example.mts\n',
      '.github/workflows/notes.md': '[Example](../../script/example.mts)\n',
      '.agents/skills/example/SKILL.md': 'Run `node script/example.mts`.\n',
      '.agents/skills/example/tool.test.mjs':
        "import test from 'node:test'\nconst command = 'node script/example.mts'\n",
      'package.json':
        '{"type":"module","scripts":{"example":"node ./script/example.mts","nested":"node packages/example/script/example.mts"}}\n',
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

    const collidingFile = path.join(root, 'script/example.js')
    writeFileSync(collidingFile, 'export const value = 3\n')
    expect(run('--write')).toMatchObject({
      status: 1,
      stderr: expect.stringContaining('script/example.ts is already in use'),
    })
    expect(readFileSync(collidingFile, 'utf8')).toBe('export const value = 3\n')
    expect(readFileSync(path.join(root, 'script/example.mts'), 'utf8')).toBe(fixtures['script/example.mts'])
    rmSync(collidingFile)

    expect(run('--write')).toMatchObject({status: 0})
    expect(readFileSync(path.join(root, 'script/example.test.ts'), 'utf8')).toBe(
      "import {test} from 'vitest'\nimport {value} from './example.ts'\n",
    )
    expect(readFileSync(path.join(root, '.github/workflows/notes.md'), 'utf8')).toBe(
      '[Example](../../script/example.ts)\n',
    )
    expect(readFileSync(path.join(root, '.agents/skills/example/SKILL.md'), 'utf8')).toBe(
      'Run `node script/example.ts`.\n',
    )
    expect(readFileSync(path.join(root, 'package.json'), 'utf8')).toBe(
      '{"type":"module","scripts":{"example":"node ./script/example.ts","nested":"node packages/example/script/example.mts"}}\n',
    )
    for (const file of [
      'script/setup',
      'packages/example/script/example.mts',
      'packages/example/package.json',
      '.github/workflows/example.lock.yml',
      '.agents/skills/example/tool.test.mjs',
    ] as const) {
      expect(readFileSync(path.join(root, file), 'utf8')).toBe(fixtures[file])
    }
    expect(run('--check')).toMatchObject({status: 0, stdout: ''})
    expect(run('--write')).toMatchObject({status: 0, stdout: ''})
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})
