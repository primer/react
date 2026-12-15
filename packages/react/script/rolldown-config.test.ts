import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {rolldown, type RolldownOptions} from 'rolldown'
import {afterAll, beforeAll, describe, expect, it} from 'vitest'

describe('rolldown.config', () => {
  const originalCwd = process.cwd()
  let esm: RolldownOptions

  beforeAll(async () => {
    // The config resolves paths relative to the package directory.
    process.chdir(path.dirname(fileURLToPath(new URL('../package.json', import.meta.url))))
    const {default: config} = await import('../rolldown.config')
    esm = config[0]
  })

  afterAll(() => {
    process.chdir(originalCwd)
  })

  it('keeps the runtime NODE_ENV check for __DEV__ code', async () => {
    const bundle = await rolldown({...esm, input: {warning: 'src/utils/warning.ts'}})

    try {
      const {output} = await bundle.generate({format: 'esm'})
      expect(output[0].code).toContain(`process.env.NODE_ENV !== "production"`)
    } finally {
      await bundle.close()
    }
  })

  it('strips the warning helpers when NODE_ENV is production', async () => {
    const bundle = await rolldown({
      ...esm,
      input: {warning: 'src/utils/warning.ts'},
      transform: {define: {'process.env.NODE_ENV': '"production"'}},
    })

    try {
      const {output} = await bundle.generate({format: 'esm'})
      expect(output[0].code).not.toContain('console.')
    } finally {
      await bundle.close()
    }
  })

  it('keeps flag-aware warning and invariant calls when NODE_ENV is production', async () => {
    const bundle = await rolldown({
      ...esm,
      input: {radio: 'src/Radio/Radio.tsx', heading: 'src/ActionList/Heading.tsx'},
      transform: {define: {'process.env.NODE_ENV': '"production"'}},
    })

    try {
      const {output} = await bundle.generate({format: 'esm'})
      const code = output.map(chunk => (chunk.type === 'chunk' ? chunk.code : '')).join('\n')
      expect(code).toContain('A radio input must have a `name` attribute')
      expect(code).toContain("ActionList.Heading shouldn't be used within an ActionMenu container")
    } finally {
      await bundle.close()
    }
  })
})
