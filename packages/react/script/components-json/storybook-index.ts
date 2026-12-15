/**
 * Write Storybook's story index (`index.json`) with only the story indexer, without bundling the preview or manager.
 * `build.ts --storybook-data` only needs the story IDs, which this produces in seconds instead of a full build.
 *
 * Uses Storybook's internal `buildIndexStandalone` API, so it exits with an error when that API is unavailable or
 * produces no stories, and CI falls back to `storybook build`.
 *
 * Usage: tsx script/components-json/storybook-index.ts [output-file]
 */
import fs from 'node:fs'
import path from 'node:path'

const outputFile = path.resolve(process.argv[2] ?? 'storybook-static/index.json')

const {buildIndexStandalone} = await import('storybook/internal/core-server')

fs.mkdirSync(path.dirname(outputFile), {recursive: true})
fs.rmSync(outputFile, {force: true})
await buildIndexStandalone({
  configDir: path.resolve('.storybook'),
  outputFile,
  packageJson: {},
  disableTelemetry: true,
})

const index: {entries?: Record<string, unknown>} = JSON.parse(fs.readFileSync(outputFile, 'utf-8'))
const entryCount = Object.keys(index.entries ?? {}).length

if (entryCount === 0) {
  throw new Error(`No stories found in ${outputFile}`)
}

// eslint-disable-next-line no-console
console.log(`Wrote ${entryCount} story index entries to ${path.relative(process.cwd(), outputFile)}`)
