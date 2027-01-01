import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {availableParallelism} from 'node:os'
import {resolve} from 'node:path'

const [variant, trial] = process.argv.slice(2)
const root = resolve(import.meta.dirname, '../..')
const workspace = resolve(root, 'packages/react')
const workspaceRequire = createRequire(resolve(workspace, 'package.json'))

function version(name: string, from = workspaceRequire): string {
  return JSON.parse(readFileSync(from.resolve(`${name}/package.json`), 'utf8')).version
}

const react = version('react')
assert.match(react, /^19\./)
assert.equal(version('react-dom'), react)
assert.equal(version('vitest'), '5.0.5')
assert.equal(process.env.CI, 'true')
assert.ok(['1', '2', '3'].includes(trial))

const timing: Record<string, number> = {}
const versions: Record<string, string> = {}
mkdirSync(resolve(root, '.test'), {recursive: true})

function measure(name: string, cwd: string, command: string, args: string[]) {
  const start = performance.now()
  execFileSync(command, args, {cwd, stdio: 'inherit'})
  timing[name] = Math.round(performance.now() - start)
}

if (variant === 'browser-pair') {
  versions.vitest = version('vitest')
  versions.rstest = version('@rstest/core', createRequire(import.meta.url))
  // Keep test bodies unchanged. Rstest lacks Vitest's userEvent and some locator matchers.
  const files = [
    'src/Flash/__tests__/Flash.test.tsx',
    'src/PageLayout/usePaneWidth.test.ts',
    'src/SelectPanel/useSelectPanel.test.tsx',
    'src/TreeView/useTreeItemCache.test.ts',
    'src/hooks/__tests__/useControllableState.test.tsx',
    'src/hooks/__tests__/useMedia.test.tsx',
    'src/hooks/__tests__/useMergedRefs.test.tsx',
    'src/hooks/__tests__/useRefObjectAsForwardedRef.test.tsx',
    'src/hooks/__tests__/useSafeTimeout.test.tsx',
    'src/hooks/__tests__/useSlots.test.tsx',
    'src/hooks/__tests__/useSyncedState.test.tsx',
  ]
  const runners = [
    () =>
      measure('vitest', workspace, '../../node_modules/.bin/vitest', [
        'run',
        '--config=vitest.config.browser.mts',
        '--maxWorkers=4',
        '--reporter=default',
        '--reporter=json',
        '--outputFile=../../.test/vitest.json',
        ...files,
      ]),
    () =>
      measure('rstest', workspace, '../../.github/react19/node_modules/.bin/rstest', [
        '--config=../../.github/react19/rstest.config.ts',
        '--pool.maxWorkers=4',
        ...files,
      ]),
  ]
  if (trial === '2') runners.reverse()
  for (const run of runners) run()
} else {
  assert.equal(variant, 'rotation')
  // Each host runs every variant, with each variant going first once.
  const order = ['control', 'six-workers', 'vitest-5.1']
  const offset = Number(trial) - 1
  for (const name of [...order.slice(offset), ...order.slice(0, offset)]) {
    const target = name === 'vitest-5.1' ? '5.1.2' : '5.0.5'
    if (version('vitest') !== target) {
      const packages = ['vitest', '@vitest/browser', '@vitest/browser-playwright', '@vitest/coverage-v8']
      execFileSync(
        'npm',
        ['install', '--no-save', '--ignore-scripts', '--no-audit', '--no-fund', ...packages.map(p => `${p}@${target}`)],
        {cwd: root, stdio: 'inherit'},
      )
    }
    assert.equal(version('react'), react)
    assert.equal(version('react-dom'), react)
    assert.equal(version('vitest'), target)
    assert.equal(version('@vitest/browser-playwright'), target)
    versions[name] = target
    execFileSync('node_modules/.bin/vitest', ['--clearCache'], {cwd: root, stdio: 'inherit'})
    measure(name, root, 'npm', [
      'test',
      '--',
      '--retry=1',
      '--reporter=default',
      '--reporter=github-actions',
      '--reporter=./packages/vitest-config/src/flaky-test-reporter.ts',
      '--reporter=json',
      `--outputFile=.test/${name}-timings.json`,
      ...(name === 'six-workers' ? ['--maxWorkers=6'] : []),
    ])
    renameSync(resolve(root, '.test/vitest-flaky-tests.json'), resolve(root, `.test/${name}-flaky.json`))
  }
}

const result = {
  variant,
  trial,
  react,
  versions,
  node: process.version,
  cpus: availableParallelism(),
  milliseconds: timing,
}
writeFileSync(resolve(root, '.test/measurement.json'), JSON.stringify(result))
process.stdout.write(`${JSON.stringify(result)}\n`)
