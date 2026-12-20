import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {describe, expect, it} from 'vitest'

const compiler = fileURLToPath(new URL('../../node_modules/@typescript/native/bin/tsc', import.meta.url))
const project = fileURLToPath(new URL('./fixtures/tsconfig.json', import.meta.url))

describe('CSS modules content mapper', () => {
  it('checks local class names and excludes global selectors', () => {
    const result = spawnSync(process.execPath, [compiler, '--project', project, '--runExternalCode'], {
      encoding: 'utf8',
    })
    expect(result.error).toBeUndefined()
    expect(result.stdout + result.stderr).toBe('')
    expect(result.status).toBe(0)
  })

  it('requires explicit permission to execute the mapper', () => {
    const result = spawnSync(process.execPath, [compiler, '--project', project], {encoding: 'utf8'})
    expect(result.error).toBeUndefined()
    expect(result.status).not.toBe(0)
    expect(result.stdout).toContain("Content mappers require the '--runExternalCode' command line flag")
  })
})
