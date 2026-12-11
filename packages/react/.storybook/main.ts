// This file has been automatically migrated to valid ESM format by Storybook.
import {defineMain} from '@storybook/react-vite/node'
import {createRequire} from 'node:module'
import path from 'node:path'

import react from '@vitejs/plugin-react'
import postcssPresetPrimer from 'postcss-preset-primer'
import {files, isSupported} from '../script/react-compiler.mjs'
import {primerDocsJson} from './docs-json/plugin.mjs'

const require = createRequire(import.meta.url)

const {DEPLOY_ENV = 'development'} = process.env
const STORYBOOK_ALLOWED_HOSTS = ['localhost', 'host.docker.internal']

type StorySortOrderEntry = string | RegExp | [string | RegExp, StorySortOrder]
type StorySortOrder = Array<StorySortOrderEntry>

interface StorySortEntry {
  title: string
  name: string
  type: 'docs' | 'story'
}

export default defineMain({
  stories:
    DEPLOY_ENV === 'development'
      ? ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|ts|tsx)']
      : // Don't include dev stories in production
        ['../src/**/*.mdx', '../src/**/!(*.dev).stories.@(js|jsx|ts|tsx)'],

  // eslint-disable-next-line camelcase -- Storybook's indexer preset name
  experimental_indexers: indexers =>
    indexers?.map(indexer => ({
      ...indexer,
      async createIndex(fileName, options) {
        const entries = await indexer.createIndex(fileName, options)
        // Generate one Docs entry from the main story file. Split story files can opt in via their own tags.
        const isMainStory = /^(?:[A-Z]|use[A-Z])[^.]*(?:\.[A-Z][^.]*)*\.stories\.[jt]sx?$/.test(path.basename(fileName))
        return isMainStory ? entries : entries.map(entry => ({...entry, tags: ['!autodocs', ...(entry.tags ?? [])]}))
      },
    })),

  storySorts: [
    (a: StorySortEntry, b: StorySortEntry) => {
      const docsEntry = Symbol('docs')
      const defaultOrder: StorySortOrder = [
        [
          // Match on any story that leads with "Components"
          'Components',
          // This is the ordering of stories under "Components", by default
          // we'll sort alphabetically
          [
            [
              '*',
              // Within a set of stories, set the order to the following
              ['README', '*', 'Playground', /Playground$/, 'Features', 'Examples'],
            ],
          ],
        ],
        'Octicons',
        [
          'Experimental',
          [
            [
              // Match on any story that leads with "Components"
              'Components',
              // This is the ordering of stories under "Components", by default
              // we'll sort alphabetically
              [
                [
                  '*',
                  // Within a set of stories, set the order to the following
                  ['README', '*', 'Playground', /Playground$/, 'Features', 'Examples'],
                ],
              ],
            ],
          ],
        ],
        'Behaviors',
        'Hooks',
        [
          'Deprecated',
          [
            [
              // Match on any story that leads with "Components"
              'Components',
              // This is the ordering of stories under "Components", by default
              // we'll sort alphabetically
              [
                [
                  '*',
                  // Within a set of stories, set the order to the following
                  ['README', '*', 'Playground', /Playground$/, 'Features', 'Examples'],
                ],
              ],
            ],
          ],
        ],
        [
          'Private',
          [
            [
              // Match on any story that leads with "Components"
              'Components',
              // This is the ordering of stories under "Components", by default
              // we'll sort alphabetically
              [
                [
                  '*',
                  // Within a set of stories, set the order to the following
                  ['README', '*', 'Playground', /Playground$/, 'Features', 'Examples'],
                ],
              ],
            ],
          ],
        ],
        '*',
      ]

      /**
       * Get the position of an item within a given order. This will return the
       * index if the item is defined in the given array, or the wildcard index
       * if it is not explicitly defined
       */
      function getPosition(order: StorySortOrder, item: string) {
        const position = order.findIndex(value => {
          if (Array.isArray(value)) {
            if (typeof value[0] === 'string') {
              return value[0] === item
            }
            return value[0].exec(item)
          }

          if (typeof value === 'string') {
            return value === item
          }

          return value.exec(item)
        })

        if (position === -1) {
          return order.indexOf('*')
        }

        return position
      }

      /**
       * Compare two separate stories at the given level for the given order.
       * The order will be relative at each level and is resolved based on the
       * current order and values of the stories
       */
      function compare(
        a: ReturnType<typeof getHierarchy>,
        b: ReturnType<typeof getHierarchy>,
        level = 0,
        order: StorySortOrder = defaultOrder,
      ): number {
        const valueA = a[level]
        const valueB = b[level]

        if (valueA === docsEntry || valueB === docsEntry) {
          return Number(valueB === docsEntry) - Number(valueA === docsEntry)
        }

        // If the stories match at the same point in the hierarchy, we'll want
        // to compare them using a relative ordering for the scheme
        if (valueA === valueB) {
          // Find the "nested order" for the hierarchy, if one exists. This
          // will correspond with the ordering of the stories within this
          // hierarchy
          const nestedOrder = order.find(value => {
            if (Array.isArray(value)) {
              return value[0] === valueA
            }
            return value === valueA
          })

          if (nestedOrder && Array.isArray(nestedOrder)) {
            return compare(a, b, level + 1, nestedOrder[1])
          }

          // If there is no nested order that we can find, look for wildcard
          // patterns
          const wildcard = order.find(value => {
            if (Array.isArray(value)) {
              return value[0] === '*'
            }
            return value === '*'
          })

          // If we have a wildcard pattern with sub-patterns to include for
          // ordering, pass them along
          if (wildcard && Array.isArray(wildcard)) {
            return compare(a, b, level + 1, wildcard[1])
          }

          // Otherwise, everything is a wildcard pattern and should be sorted
          // alphabetically at this level
          return compare(a, b, level + 1, ['*'])
        }

        // If the stories do not currently match in the same hierarchy, get the
        // position of each and compare them.
        const positionA = getPosition(order, valueA)
        const positionB = getPosition(order, valueB)

        // If the positions are the same, sort them alphabetically
        if (positionA === positionB) {
          return valueA.localeCompare(valueB)
        }

        // Otherwise, compare by position in the given order
        return positionA - positionB
      }

      function getHierarchy(story: StorySortEntry): Array<string | typeof docsEntry> {
        return [...story.title.split('/'), story.type === 'docs' ? docsEntry : story.name]
      }

      return compare(getHierarchy(a), getHierarchy(b)) || a.name.localeCompare(b.name)
    },
  ],

  staticDirs: ['../static'],

  addons: [
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-links'),
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@github-ui/storybook-addon-performance-panel'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {
      strictMode: true,
    },
  },

  core: {
    allowedHosts: STORYBOOK_ALLOWED_HOSTS,
  },

  async viteFinal(config) {
    config.define = {
      ...config.define,
      __DEV__: JSON.stringify(true),
    }

    if (!config.css) {
      config.css = {}
    }

    if (!config.css.modules) {
      config.css.modules = {}
    }

    config.css.modules.generateScopedName = 'prc-[folder]-[local]-[hash:base64:5]'

    if (!config.css.postcss) {
      config.css.postcss = {}
    }

    if (typeof config.css.postcss !== 'string') {
      config.css.postcss.plugins = [postcssPresetPrimer()]
    }

    config.plugins = [
      ...(config.plugins ?? []),
      react({
        compiler: {
          sources: files.filter(isSupported),
          target: '18',
        },
      }),
      primerDocsJson({root: path.resolve(import.meta.dirname, '..')}),
    ]

    if (DEPLOY_ENV === 'development') {
      config.server = {
        ...config.server,
        allowedHosts: STORYBOOK_ALLOWED_HOSTS,
      }
    }

    return config
  },

  features: {
    backgrounds: false,
    componentsManifest: true,
  },
})

function getAbsolutePath(value: string) {
  return path.dirname(require.resolve(path.join(value, 'package.json')))
}
