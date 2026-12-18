import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {fixupConfigRules, fixupPluginRules} from '@eslint/compat'
import {FlatCompat} from '@eslint/eslintrc'
import js from '@eslint/js'
import eslintReact from '@eslint-react/eslint-plugin'
import vitest from '@vitest/eslint-plugin'
import primerLocal from './script/eslint-rules/index.ts'
import {defineConfig, globalIgnores} from 'eslint/config'
import githubPlugin from 'eslint-plugin-github'
import storybook from 'eslint-plugin-storybook'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefreshPlugin from 'eslint-plugin-react-refresh'
import reactYouMightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect'
import {unsupportedPatterns as reactCompilerUnsupported} from './packages/react/script/react-compiler.mjs'
import playwright from 'eslint-plugin-playwright'
import prettierRecommended from 'eslint-plugin-prettier/recommended'
import primerReact from 'eslint-plugin-primer-react'
import testingLibrary from 'eslint-plugin-testing-library'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
})

const github = githubPlugin.getFlatConfigs()

/**
 * @type {import('@eslint/js').FlatConfig}
 */
const config = defineConfig([
  globalIgnores([
    '.agents/**/*',
    '**/.cache',
    'coverage/**/*',
    'docs/public/**/*',
    'types/**/*',
    'consumer-test/**/*',
    'contributor-docs/adrs/*',
    'examples/codesandbox/**/*',
    'packages/react/src/utils/polymorphic.ts',
    '**/storybook-static',
    '**/CHANGELOG.md',
    '**/node_modules/**/*',
    '**/storybook-static/**/*',
    '**/.next/**/*',
    'dist/**/*',
    '**/dist/**/*',
    'script/component-status-project/**',
    '**/*.module.css.d.ts',
    '**/.playwright/**',
  ]),

  js.configs.recommended,

  ...fixupConfigRules([react.configs.flat.recommended, react.configs.flat['jsx-runtime']]),
  reactHooks.configs.flat['recommended-latest'],
  {
    files: ['**/*.{jsx,tsx}'],
    plugins: {
      'react-refresh': reactRefreshPlugin,
    },
    rules: {
      'react-refresh/only-export-components': [
        'error',
        {
          allowConstantExport: true,
          allowExportNames: ['metadata'],
          extraHOCs: ['assign', 'fixedForwardRef'],
        },
      ],
    },
  },
  // Disable react-compiler rule for files not yet migrated
  {
    files: reactCompilerUnsupported.map(p => `packages/react/${p}`),
    rules: {
      'react-compiler/react-compiler': 'off',
    },
  },

  ...fixupConfigRules([github.browser, github.recommended, github.react]),

  ...fixupConfigRules([prettierRecommended]),

  tseslint.configs.recommended,
  // @eslint-react/eslint-plugin
  eslintReact.configs['recommended-typescript'],
  {
    rules: {
      '@eslint-react/dom/no-dangerously-set-innerhtml': 'off',
      '@eslint-react/dom/no-flush-sync': 'off',
      '@eslint-react/dom/no-missing-button-type': 'off',
      '@eslint-react/hooks-extra/no-direct-set-state-in-use-effect': 'off',
      '@eslint-react/hooks-extra/no-unnecessary-use-prefix': 'off',
      '@eslint-react/jsx-key-before-spread': 'off',
      '@eslint-react/no-array-index-key': 'off',
      '@eslint-react/no-children-count': 'off',
      '@eslint-react/no-children-for-each': 'off',
      '@eslint-react/no-children-map': 'off',
      '@eslint-react/no-children-only': 'off',
      '@eslint-react/no-children-to-array': 'off',
      '@eslint-react/no-clone-element': 'off',
      '@eslint-react/no-create-ref': 'off',
      '@eslint-react/no-nested-component-definitions': 'off',
      '@eslint-react/no-prop-types': 'error',
      '@eslint-react/no-unstable-context-value': 'off',
      '@eslint-react/no-unstable-default-props': 'error',
      '@eslint-react/no-useless-forward-ref': 'error',
    },
  },

  // Component rules. Existing violations are in eslint-suppressions.json.
  {
    files: ['packages/react/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.*', '**/__tests__/**', '**/*.stories.*', '**/*.figma.*', '**/*.d.ts'],
    plugins: {'primer-local': primerLocal},
    rules: {
      '@eslint-react/no-children-count': 'error',
      '@eslint-react/no-children-for-each': 'error',
      '@eslint-react/no-children-map': 'error',
      '@eslint-react/no-children-only': 'error',
      '@eslint-react/no-children-to-array': 'error',
      '@eslint-react/no-clone-element': 'error',
      'primer-local/console-warning': 'error',
      'primer-local/element-type-check': 'error',
      'primer-local/own-live-region': 'error',
    },
  },
  {
    files: ['packages/react/src/**/*.test.{ts,tsx}'],
    plugins: {'primer-local': primerLocal},
    rules: {'primer-local/render-tree-snapshot': 'error'},
  },

  // eslint-plugin-react-you-might-not-need-an-effect
  reactYouMightNotNeedAnEffect.configs.recommended,

  {
    extends: fixupConfigRules(compat.extends('plugin:clsx/recommended', 'plugin:ssr-friendly/recommended')),
  },

  // eslint-plugin-primer-react
  {
    plugins: {
      'primer-react': fixupPluginRules(primerReact),
    },
    rules: {
      'primer-react/direct-slot-children': 'error',
      'primer-react/a11y-tooltip-interactive-trigger': 'error',
      'primer-react/new-color-css-vars': 'error',
      'primer-react/a11y-explicit-heading': 'error',
      'primer-react/no-deprecated-props': 'error',
      'primer-react/a11y-remove-disable-tooltip': 'error',
      'primer-react/prefer-action-list-item-onselect': 'error',
    },
  },

  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.commonjs,
        ...globals.node,
        __DEV__: 'readonly',
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      'react-hooks': {
        additionalEffectHooks: '(useDevOnlyEffect)',
      },
    },
    rules: {
      'no-shadow': 'off',
      'react/button-has-type': 'error',
      'react/prop-types': 'off',
      'react/display-name': 'off',
      'react/jsx-uses-react': 'error',
      'react-hooks/exhaustive-deps': 'error',
      camelcase: [
        'error',
        {
          allow: [
            'dark_dimmed',
            // Allow feature flag names that start with `primer_react_`
            '^primer_react_',
          ],
        },
      ],
      // Overrides from updating plugin:github
      'filenames/match-regex': 'off',
      'import/extensions': 'off',
      'import/namespace': 'off',
      'import/no-commonjs': 'off',
      'import/no-nodejs-modules': 'off',
      'import/no-dynamic-require': 'off',
      'import/no-unresolved': 'off',
      'i18n-text/no-en': 'off',
      'github/filenames-match-regex': 'off',
      'github/no-inner-html': 'off',
      'github/role-supports-aria-props': 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExpressionStatement[directive="use no memo"]',
          message: 'The "use no memo" directive is not allowed.',
        },
      ],
    },
  },

  // rules which apply only to JS
  {
    files: ['**/*.{js,jsx,mjs}'],
    rules: {
      'eslint-comments/no-use': 'off',
      'import/no-namespace': 'off',
      'import/no-named-as-default': 'off',
      'import/no-named-as-default-member': 'off',
      'primer-react/direct-slot-children': ['error', {skipImportCheck: true}],
      'no-unused-vars': [
        'error',
        {
          ignoreRestSiblings: true,
        },
      ],
    },
  },

  // rules which apply only to TS
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-shadow': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-ignore': 'allow-with-description',
        },
      ],
      // Remove after initial migration to eslint v9
      '@typescript-eslint/no-unused-expressions': 'off',
      'import/default': 'off',
      'import/no-deprecated': 'off',
      'import/no-named-as-default': 'off',
      'import/no-named-as-default-member': 'off',
      'primer-react/direct-slot-children': ['error', {skipImportCheck: true}],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              importNames: ['useLayoutEffect'],
              message:
                'Please use the `useIsomorphicLayoutEffect` hook from `src/hooks/useIsomorphicLayoutEffect.ts` instead',
            },
            {
              name: 'clsx',
              importNames: ['default'],
              message: 'Use the named import instead: `import {clsx} from "clsx"`',
            },
          ],
          patterns: [
            {
              group: ['**/utils/ssr'],
              importNames: ['useSSRSafeId'],
              message: 'Please use the `useId` hook from `src/hooks/useId.ts` instead',
            },
          ],
        },
      ],
    },
  },

  // Tests
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      '@eslint-react/no-unstable-default-props': 'off',
      '@eslint-react/no-useless-forward-ref': 'off',
    },
  },

  // eslint-plugin-vitest
  {
    files: ['**/*.test.{ts,tsx}'],
    ignores: ['**/e2e/**'],
    plugins: {
      vitest,
    },
    rules: {
      ...vitest.configs.recommended.rules,
      'vitest/no-conditional-expect': 'off',
    },
    settings: {
      vitest: {
        typecheck: true,
      },
    },
    languageOptions: {
      globals: {
        ...vitest.environments.env.globals,
      },
    },
  },

  // eslint-plugin-testing-library
  {
    files: ['**/*.test.{ts,tsx}'],
    ignores: ['**/e2e/**'],
    plugins: {
      testingLibrary,
    },
    ...testingLibrary.configs['flat/react'],
    rules: {
      'testing-library/prefer-screen-queries': 'off',
      'testing-library/no-node-access': 'off',
      'testing-library/no-container': 'off',
      'testing-library/render-result-naming-convention': 'off',
      'testing-library/prefer-presence-queries': 'off',
      'testing-library/prefer-find-by': 'off',
      'testing-library/no-wait-for-multiple-assertions': 'off',
    },
  },

  {
    files: ['**/*.types.test.{ts,tsx}'],
    rules: {
      '@eslint-react/no-useless-forward-ref': 'off',
      // We often use assertions that are not used in type tests
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },

  // Script files that run in a Node.js context and may be CommonJS
  {
    files: ['**/script/**/*.{ts,tsx,mts,mtsx,cjs,js,mjs}', '**/*.config.{ts,tsx,mts,mtsx,cjs,js,mjs}'],
    rules: {
      'import/extensions': 'off',
      'import/namespace': 'off',
      'import/no-commonjs': 'off',
      'import/no-nodejs-modules': 'off',
      'import/no-dynamic-require': 'off',
      'import/no-unresolved': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    files: ['script/check-classname-tests.ts', 'script/migrate-script-extensions.ts'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    files: ['script/eslint-rules/rules/__tests__/*.test.ts'],
    rules: {
      'github/unescaped-html-literal': 'off',
    },
  },
  {
    files: ['script/component-api*.ts', 'script/component-api/**/*.ts', 'script/recommend-integration-tests.test.ts'],
    rules: {
      '@typescript-eslint/ban-ts-comment': ['error', {'ts-nocheck': 'allow-with-description'}],
      '@typescript-eslint/no-unnecessary-condition': 'off',
    },
  },

  // Packages that may run in a Node.js context
  {
    files: [
      'packages/postcss-preset-primer/**/**.{ts,tsx,mts,mtsx,cjs,js,mjs}',
      'packages/rolldown-plugin-import-css/**/**.{ts,tsx,mts,mtsx,cjs,js,mjs}',
      'packages/rolldown-plugin-preserve-directives/**/**.{ts,tsx,mts,mtsx,cjs,js,mjs}',
    ],
    rules: {
      'import/no-nodejs-modules': 'off',
    },
  },

  {
    files: ['**/playwright.config.ts', 'e2e/**/*.{ts,tsx}'],
    plugins: {
      playwright,
    },
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/expect-expect': 'off',
      'playwright/no-conditional-expect': 'off',
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-wait-for-selector': 'off',
      'playwright/valid-title': 'off',
    },
  },

  // Storybook stories
  ...fixupConfigRules(storybook.configs['flat/recommended']),

  // packages/mcp
  {
    files: ['packages/mcp/src/**/*.{ts,tsx}'],
    rules: {
      // We emit structured XML in the MCP server which is incorrectly being
      // flagged as HTML
      'github/unescaped-html-literal': 'off',
    },
  },

  // next-env.d.ts files
  {
    files: ['**/next-env.d.ts'],
    rules: {
      '@typescript-eslint/triple-slash-reference': 'off',
    },
  },
])

export default tseslint.config(config)
