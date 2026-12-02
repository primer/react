import path from 'node:path'
import {defineConfig} from '@playwright/test'
import './e2e/matchers/toHaveNoViolations'
import {readSelection} from './e2e/test-helpers/selection'

const selection = readSelection()

export default defineConfig({
  // https://playwright.dev/docs/api/class-testconfig#test-config-test-dir
  testDir: path.join(__dirname, 'e2e'),
  testIgnore: ['**/matchers/**', '**/test-helpers/**'],
  testMatch: selection
    ? selection.files.map(
        filename => new RegExp(`^${path.join(__dirname, filename).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
      )
    : '**/*.test.ts',

  // https://playwright.dev/docs/api/class-testconfig#test-config-timeout
  timeout: 1000 * 15,

  // https://playwright.dev/docs/api/class-testconfig#test-config-output-dir
  outputDir: path.join(__dirname, '.playwright', 'results'),
  snapshotDir: path.join(__dirname, '.playwright', 'snapshots'),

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
    process.env.CI ? ['blob'] : ['html', {open: 'never', outputFolder: path.join(__dirname, '.playwright/report')}],
    [
      'json',
      {
        outputFile: path.join(__dirname, '.playwright', 'results.json'),
      },
    ],
    [path.join(__dirname, 'e2e', 'stress-test-reporter.ts')],
  ],
})
