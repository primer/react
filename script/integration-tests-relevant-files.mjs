#!/usr/bin/env node

// Reads a newline-separated list of changed file paths from stdin and prints
// the ones that can change what `@primer/react` publishes (and therefore what
// github/github-ui consumes). Used by .github/workflows/recommend-integration-tests.yml
// to decide whether integration tests should be recommended.

import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const PACKAGE_ROOT = 'packages/react/'

// Files outside of `src/` that affect the published package or its build output
const buildFiles = new Set([
  'package.json',
  'babel.config.cjs',
  'babel-defines.cjs',
  'rolldown.config.ts',
  'tsconfig.json',
  'tsconfig.build.json',
  'script/build',
  'script/react-compiler.mjs',
])

const buildDirectories = ['@types/', 'script/components-json/', 'script/hooks-json/']

// Files in `src/` that are never bundled into the published package
const nonPublishedSourceFiles = new Set([
  'utils/testing.tsx',
  'utils/testing/profiler.tsx',
  'utils/test-deprecations.tsx',
  'utils/test-matchers.tsx',
  'Timeline/internal/timelineStoryHelpers.module.css',
  'ToggleSwitch/ToggleSwitchStoryWrapper.tsx',
  'ToggleSwitch/ToggleSwitchStoryWrapper.module.css',
])

const nonPublishedSourcePatterns = [
  // __tests__, __snapshots__, __fixtures__, __mocks__, etc.
  /(^|\/)__[^/]+__\//,
  /(^|\/)stories\//,
  /(^|\/)storybook\//,
  /\.(test|spec)\.[cm]?[jt]sx?(\.snap)?$/,
  /\.stories\.[cm]?[jt]sx?$/,
  /\.stories\.module\.css$/,
  /\.(test|dev)\.module\.css$/,
  /\.figma\.tsx$/,
  /\.docs\.json$/,
  /\.hookDocs\.json$/,
  /\.mdx?$/,
  /(^|\/)[^/]*[Ss]tory-?[Hh]elpers\.[cm]?[jt]sx?$/,
  /(^|\/)mock-story-data\.[cm]?[jt]sx?$/,
  /(^|\/)StressTest\.(tsx|module\.css)$/,
]

export function isIntegrationRelevant(filepath) {
  if (!filepath.startsWith(PACKAGE_ROOT)) {
    return false
  }

  const relativePath = filepath.slice(PACKAGE_ROOT.length)

  if (buildFiles.has(relativePath) || buildDirectories.some(directory => relativePath.startsWith(directory))) {
    return true
  }

  if (!relativePath.startsWith('src/')) {
    return false
  }

  const sourcePath = relativePath.slice('src/'.length)
  if (nonPublishedSourceFiles.has(sourcePath)) {
    return false
  }

  return !nonPublishedSourcePatterns.some(pattern => pattern.test(sourcePath))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readFileSync(0, 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

  const relevantFiles = files.filter(isIntegrationRelevant)
  if (relevantFiles.length > 0) {
    process.stdout.write(`${relevantFiles.join('\n')}\n`)
  }
}
