import path from 'node:path'
import {defineConfig} from '@playwright/test'
import './e2e/matchers/toHaveNoViolations'

export default defineConfig({
  // https://playwright.dev/docs/api/class-testconfig#test-config-test-dir
  testDir: path.join(import.meta.dirname, 'e2e'),
  testIgnore: ['**/matchers/**', '**/test-helpers/**'],
  testMatch: '**/*.test.ts',

  // https://playwright.dev/docs/api/class-testconfig#test-config-timeout
  timeout: 1000 * 15,

  // https://playwright.dev/docs/api/class-testconfig#test-config-output-dir
  outputDir: path.join(import.meta.dirname, '.playwright', 'results'),
  snapshotDir: path.join(import.meta.dirname, '.playwright', 'snapshots'),

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  use: {
    contextOptions: {
      reducedMotion: 'reduce',
    },
    screenshot: 'only-on-failure',
    viewport: {
      // Large breakpoint
      // @see https://primer.style/primitives/spacing#breakpoints
      width: 1012,
      height: 768,
    },
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
    },
  },
  reporter: [
    ['line'],
    process.env.CI
      ? ['blob']
      : ['html', {open: 'never', outputFolder: path.join(import.meta.dirname, '.playwright/report')}],
    [
      'json',
      {
        outputFile: path.join(import.meta.dirname, '.playwright', 'results.json'),
      },
    ],
    [path.join(import.meta.dirname, 'e2e', 'stress-test-reporter.ts')],
  ],
})
