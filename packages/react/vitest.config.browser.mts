import react from '@vitejs/plugin-react'
import {playwright} from '@vitest/browser-playwright'
import {defineConfig} from '@primer/vitest-config/config'
import postcssPresetPrimer from 'postcss-preset-primer'
import {stubPrimerDocsJson} from './.storybook/docs-json/plugin.mjs'
import {files, isSupported} from './script/react-compiler.mjs'

export default defineConfig({
  css: {
    modules: {
      generateScopedName: 'prc-[folder]-[local]-[hash:base64:5]',
    },
    postcss: {
      plugins: [postcssPresetPrimer()],
    },
  },
  plugins: [
    stubPrimerDocsJson(),
    react({
      compiler: {
        target: '18',
        sources: files.filter(isSupported),
      },
    }),
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  define: {
    __DEV__: true,
    'process.env.CI': JSON.stringify(process.env.CI),
  },
  test: {
    name: '@primer/react',
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/generated/**',
      '**/*.figma.tsx',
      '**/*.types.test.ts',
      '**/*.types.test.tsx',
      '**/*.rsc.test.tsx',
      'src/__tests__/docs-json.test.ts',
      'src/__tests__/exports.test.ts',
      'src/__tests__/ssr.test.tsx',
      'src/__tests__/storybook.test.tsx',
    ],
    include: ['src/**/*.test.?(c|m)[jt]s?(x)'],
    setupFiles: ['config/vitest/browser/setup.ts'],
    css: {
      include: [/.+/],
    },
    browser: {
      provider: playwright(),
      enabled: true,
      headless: process.env.DEBUG_BROWSER_TESTS === 'true' ? false : true,
      instances: [
        {
          browser: 'chromium',
        },
      ],
      screenshotFailures: false,
    },
  },
})
