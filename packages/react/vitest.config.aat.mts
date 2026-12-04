import react from '@vitejs/plugin-react'
import {playwright} from '@vitest/browser-playwright'
import {defineConfig} from 'vitest/config'
import postcssPresetPrimer from 'postcss-preset-primer'

export default defineConfig({
  css: {
    modules: {
      generateScopedName: 'prc-[folder]-[local]-[hash:base64:5]',
    },
    postcss: {
      plugins: [postcssPresetPrimer()],
    },
  },
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  define: {
    __DEV__: true,
    'process.env.CI': JSON.stringify(process.env.CI),
  },
  test: {
    name: '@primer/react (aat)',
    include: ['aat/**/*.test.tsx'],
    setupFiles: ['aat/setup.ts'],
    testTimeout: 60_000,
    css: {
      include: [/.+/],
    },
    browser: {
      provider: playwright({
        contextOptions: {
          reducedMotion: 'reduce',
        },
      }),
      enabled: true,
      headless: process.env.DEBUG_BROWSER_TESTS !== 'true',
      viewport: {
        width: 1012,
        height: 768,
      },
      instances: [
        {
          browser: 'chromium',
        },
      ],
      screenshotFailures: false,
    },
  },
})
