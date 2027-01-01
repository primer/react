import {resolve} from 'node:path'
import {defineConfig} from '@playwright/test'
import config from '../../playwright.config'

const baseURL = 'http://127.0.0.1:6419'
process.env.STORYBOOK_URL = baseURL
const output = process.env.BENCHMARK_STACK === 'true' ? 'screenshots-stack.json' : 'screenshots.json'

// Serialize passes so neither variant competes with the other for workers.
const order = ['prepare', 'individual', 'grid', 'grid', 'individual', 'grid', 'individual', 'individual', 'grid']
const names = order.map((mode, i) => `${i}-${mode}`)

export default defineConfig({
  ...config,
  testDir: import.meta.dirname,
  testMatch: 'grid.spec.ts',
  retries: 0,
  updateSnapshots: 'none',
  snapshotDir: resolve(import.meta.dirname, '../../.test/references'),
  snapshotPathTemplate: '{snapshotDir}/{arg}{ext}',
  outputDir: resolve(import.meta.dirname, '../../.test/results'),
  reporter: [['dot'], ['json', {outputFile: resolve(import.meta.dirname, '../../.test', output)}]],
  webServer: {command: 'node server.ts', url: `${baseURL}/index.json`},
  use: {...config.use, baseURL},
  projects: order.map((mode, i) => ({
    name: names[i],
    grep: new RegExp(`@${mode}`),
    dependencies: i === 0 ? [] : [names[i - 1]],
  })),
})
