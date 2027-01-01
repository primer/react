import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {availableParallelism} from 'node:os'
import {resolve} from 'node:path'

const [variant, trial] = process.argv.slice(2)
const root = resolve(import.meta.dirname, '../..')
const workspace = resolve(root, 'packages/react')
const require = createRequire(resolve(workspace, 'package.json'))
const react: string = require('react/package.json').version
const vitest: string = require('vitest/package.json').version
assert.match(react, /^19\./)
assert.equal(require('react-dom/package.json').version, react)
assert.equal(vitest, variant === 'vitest-5.1' ? '5.1.2' : '5.0.5')
assert.equal(process.env.CI, 'true')

const timing: Record<string, number> = {}
mkdirSync(resolve(root, '.test'), {recursive: true})

function measure(name: string, cwd: string, command: string, args: string[]) {
  const start = performance.now()
  execFileSync(command, args, {cwd, stdio: 'inherit'})
  timing[name] = Math.round(performance.now() - start)
}

if (variant === 'browser-pair') {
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
  assert.ok(['control', 'vitest-5.1', 'six-workers'].includes(variant))
  measure('full', root, 'npm', [
    'test',
    '--',
    '--retry=1',
    '--reporter=default',
    '--reporter=github-actions',
    '--reporter=./packages/vitest-config/src/flaky-test-reporter.ts',
    '--reporter=json',
    '--outputFile=.test/vitest-timings.json',
    ...(variant === 'six-workers' ? ['--maxWorkers=6'] : []),
  ])
}

const result = {
  variant,
  trial,
  react,
  vitest,
  node: process.version,
  cpus: availableParallelism(),
  milliseconds: timing,
}
writeFileSync(resolve(root, '.test/measurement.json'), JSON.stringify(result))
process.stdout.write(`${JSON.stringify(result)}\n`)
