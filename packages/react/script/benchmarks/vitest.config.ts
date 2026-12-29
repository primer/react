import {defineConfig} from 'vitest/config'
import browser from '../../vitest.config.browser.mjs'

// Reuse the component test environment without including stress cases in npm test.
export default defineConfig({
  ...browser,
  test: {
    ...browser.test,
    include: ['script/benchmarks/**/*.test.tsx'],
    fileParallelism: false,
    testTimeout: 120_000,
  },
})
