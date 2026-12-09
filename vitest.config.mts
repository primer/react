import {defineConfig} from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'scripts',
          include: ['script/**/*.test.mts'],
          environment: 'node',
        },
      },
      'packages/*/vitest.config.ts',
      'packages/*/vitest.config.mts',
      'packages/*/vitest.config.browser.ts',
      'packages/*/vitest.config.browser.mts',
      'packages/*/vitest.config.rsc.mts',
    ],
  },
})
