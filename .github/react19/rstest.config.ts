import {resolve} from 'node:path'
import {pluginReact} from '@rsbuild/plugin-react'
import {defineConfig, type RsbuildPlugin} from '@rstest/core'
import postcssPresetPrimer from 'postcss-preset-primer'

const root = resolve(import.meta.dirname, '../../packages/react')
const primerCSS: RsbuildPlugin = {
  name: 'primer-css',
  setup(api) {
    api.modifyRsbuildConfig(config => {
      config.tools = {...config.tools, postcss: {postcssOptions: {plugins: [postcssPresetPrimer()]}}}
    })
  },
}

export default defineConfig({
  root,
  reporters: ['default', ['json', {outputPath: resolve(root, '../../.test/rstest.json')}]],
  include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  exclude: ['**/*.types.test.*', '**/*.rsc.test.*'],
  plugins: [pluginReact({reactCompiler: {target: '18'}}), primerCSS],
  setupFiles: [resolve(root, '../vitest-config/src/setup.ts'), resolve(root, 'config/vitest/browser/setup.ts')],
  source: {
    define: {__DEV__: 'true', __VITEST_FAIL_ON_CONSOLE__: 'true', 'process.env.CI': '"true"'},
  },
  resolve: {
    alias: {
      vitest$: resolve(import.meta.dirname, 'vitest.ts'),
      'vitest/browser$': '@rstest/browser',
      react: resolve(root, 'node_modules/react'),
      'react-dom': resolve(root, 'node_modules/react-dom'),
    },
  },
  browser: {
    enabled: true,
    provider: 'playwright',
    viewport: {width: 414, height: 896},
    headless: true,
    screenshotFailures: false,
  },
})
