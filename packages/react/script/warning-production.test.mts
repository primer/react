import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {rolldown} from 'rolldown'
import {describe, expect, it, vi} from 'vitest'

describe('devError', () => {
  it('does not log when compiled with production __DEV__', async () => {
    const bundle = await rolldown({
      input: fileURLToPath(new URL('../src/utils/warning.ts', import.meta.url)),
      transform: {define: {__DEV__: 'false'}},
    })

    try {
      const {output} = await bundle.generate({format: 'cjs'})
      const exports: {devError?: (message: string) => void} = {}
      const consoleError = vi.fn()

      runInNewContext(output[0].code, {
        exports,
        module: {exports},
        console: {error: consoleError},
      })

      if (typeof exports.devError !== 'function') {
        throw new Error('Expected devError to be exported from the compiled utility')
      }

      exports.devError('test')
      expect(consoleError).not.toHaveBeenCalled()
    } finally {
      await bundle.close()
    }
  })
})
