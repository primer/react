// Decides whether a pull request changes @primer/react code that github/github-ui depends on.
// Shared by .github/workflows/recommend-integration-tests.yml and .github/workflows/status-checks.yml.

import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

// @primer/react and the local packages that packages/react/rolldown.config.ts imports.
const sourceRoots: ReadonlyArray<string> = [
  'packages/react/',
  'packages/postcss-preset-primer/',
  'packages/rolldown-plugin-import-css/',
  'packages/rolldown-plugin-preserve-directives/',
]
const rootManifest = 'package.json'
// Root files that the @primer/react build reads. packages/react/tsconfig.json extends tsconfig.base.json.
const rootSources: ReadonlyArray<string> = [rootManifest, 'tsconfig.base.json']
const manifests: ReadonlySet<string> = new Set([rootManifest, ...sourceRoots.map(root => `${root}package.json`)])

// Paths relative to a source root that do not affect consumers.
const ignoredPaths: ReadonlyArray<RegExp> = [
  /^(\.storybook|static|config\/vitest)\//,
  /^vitest\.config(\.\w+)?\.mts$/,
  /^figma\.config\.json$/,
  /(^|\/)(__tests__|__snapshots__|__fixtures__)\//,
  /(^|\/)[^/]+\.(test|spec)\.[cm]?[jt]sx?$/,
  /\.stories\.([cm]?[jt]sx?|module\.css)$/,
  /\.figma\.tsx$/,
  /\.(docs|hookDocs)\.json$/,
  /\.mdx?$/,
]

// devDependencies used only for Storybook, tests, or docs.
const ignoredDevDependencies: ReadonlyArray<RegExp> = [
  /^@storybook\//,
  /^storybook$/,
  /^@testing-library\//,
  /^@vitest\//,
  /^vitest(-|$)/,
  /^@playwright\//,
  /^playwright$/,
  /^axe-core$/,
  /^@github\/axe-github$/,
  /^@figma\/code-connect$/,
  /(^|\/)markdownlint(-|$)/,
  /^doctoc$/,
  /^@primer\/doc-gen$/,
  /^eslint-plugin-(storybook|testing-library|playwright)$/,
  /^@github-ui\/storybook-addon-/,
]

type Git = (...args: Array<string>) => string

interface Manifest {
  scripts?: Record<string, string>
  devDependencies?: Record<string, string>
  [key: string]: unknown
}

interface Options {
  head: string
  cwd?: string
}

export function isSourcePath(path: string): boolean {
  if (rootSources.includes(path)) {
    return true
  }
  const root = sourceRoots.find(prefix => {
    return path.startsWith(prefix)
  })
  if (!root) {
    return false
  }
  const relative = path.slice(root.length)
  return relative !== '' && !ignoredPaths.some(pattern => pattern.test(relative))
}

function createGit(cwd: string): Git {
  return (...args) => {
    return execFileSync('git', args, {cwd, encoding: 'utf8'})
  }
}

function readManifest(git: Git, sha: string, path: string): Manifest | null {
  try {
    return JSON.parse(git('show', `${sha}:${path}`))
  } catch {
    return null
  }
}

// Drops fields that only affect Storybook, tests, docs, or (for the root manifest) repository scripts.
function normalizeManifest(pkg: Manifest | null, path: string): string {
  if (!pkg) {
    return ''
  }
  const {scripts, devDependencies, ...rest} = pkg
  const normalized: Manifest = path === rootManifest ? rest : {...rest, scripts}
  if (devDependencies) {
    normalized.devDependencies = Object.fromEntries(
      Object.entries(devDependencies).filter(([name]) => {
        return !ignoredDevDependencies.some(pattern => pattern.test(name))
      }),
    )
  }
  return JSON.stringify(normalized)
}

export function needsIntegrationTests({base, head, cwd = process.cwd()}: Options & {base: string}): boolean {
  const git = createGit(cwd)
  const changedPaths = git(
    'diff',
    '--name-only',
    '-z',
    '--no-renames',
    `${base}...${head}`,
    '--',
    ...rootSources,
    ...sourceRoots,
  )
    .split('\0')
    .filter(isSourcePath)
  let mergeBase: string | undefined
  return changedPaths.some(path => {
    if (!manifests.has(path)) {
      return true
    }
    mergeBase ??= git('merge-base', base, head).trim()
    const before = readManifest(git, mergeBase, path)
    const after = readManifest(git, head, path)
    return !before || !after || normalizeManifest(before, path) !== normalizeManifest(after, path)
  })
}

// Hash the head's source tree so base updates and docs-only pushes don't change it.
export function getSourceFingerprint({head, cwd = process.cwd()}: Options): string {
  const git = createGit(cwd)
  const sources = git('ls-tree', '-r', '-z', head, '--', ...rootSources, ...sourceRoots)
    .split('\0')
    .filter(entry => {
      const path = entry.slice(entry.indexOf('\t') + 1)
      return path !== rootManifest && isSourcePath(path)
    })
  sources.push(normalizeManifest(readManifest(git, head, rootManifest), rootManifest))
  return createHash('sha256').update(sources.join('\0')).digest('hex')
}

if (import.meta.main) {
  const [base, head] = process.argv.slice(2)
  if (!base || !head) {
    process.stderr.write('Usage: node script/integration-tests.ts <base-sha> <head-sha>\n')
    process.exit(1)
  }
  process.stdout.write(`recommended=${needsIntegrationTests({base, head})}\n`)
  process.stdout.write(`fingerprint=${getSourceFingerprint({head})}\n`)
}
