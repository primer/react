import {defineConfig} from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      include: ['packages/*/src/**/*.{ts,tsx,js,mts,mjs}', 'script/**/*.ts'],
      exclude: [
        '**/{__tests__,__fixtures__,__mocks__,generated}/**',
        '**/*.{test,spec,stories,figma,d}.{ts,tsx,js,mts,mjs}',
      ],
      reporter: ['text-summary', 'html', 'json-summary'],
      reportOnFailure: true,
    },
    projects: [
      {
        test: {
          name: 'scripts',
          include: ['script/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'skills',
          include: ['.agents/skills/**/*.test.{ts,mjs}'],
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
