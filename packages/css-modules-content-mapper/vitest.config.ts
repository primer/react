import {defineConfig} from 'vitest/config'

export default defineConfig({
  test: {
    name: '@primer/css-modules-content-mapper',
    include: ['index.test.ts'],
    environment: 'node',
  },
})
