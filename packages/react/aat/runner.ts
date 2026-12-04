import {composeStories} from '@storybook/react-vite'
import type {Meta, StoryFn, StoryObj} from '@storybook/react-vite'
import axe from 'axe-core'
import type {AxeResults, RunOptions} from 'axe-core'
import axeGithub from '@github/axe-github'
import {afterAll, beforeAll, describe, test} from 'vitest'

// Copied from e2e/components/Axe.test.ts
const SKIPPED_STORIES = new Set([
  'components-treeview-features--stress-test',
  'components-treeview-features--contain-intrinsic-size',
  'deprecated-components-flash-features--with-icon-action-dismiss',
  'deprecated-components-flash-features--with-icon-and-action',
  'components-filteredactionlist--default',
  'components-filteredactionlist-features--loading-with-body-skeleton',
  'components-filteredactionlist-features--loading-with-body-spinner',
  'components-filteredactionlist-features--radio-select',
  'components-filteredactionlist-features--virtualized-list',
  'components-filteredactionlist-features--with-groups',
  'components-filteredactionlist-features--with-no-results-message',
  'components-pagelayout-performance-tests--medium-content',
  'components-pagelayout-performance-tests--heavy-content',
])

// Copied from e2e/matchers/toHaveNoViolations.ts
const COLOR_CONTRAST_SKIP = new Set([
  'experimental-components-hidden-examples--pull-request-page',
  'components-underlinenav-examples--pull-request-page',
  'components-actionmenu-examples--groups-and-descriptions',
  'components-button-features--expanded-button',
  'components-formcontrol-features--with-caption-and-disabled',
  'components-formcontrol-features--with-leading-visual',
  'components-pageheader-examples--issues-page',
  'components-pageheader-examples--with-page-layout',
  'components-pageheader-examples--pull-request-page',
  'experimental-components-hidden-examples--pull-request-page-on-narrow-viewport',
  'components-pageheader-examples--pull-request-page-on-narrow-viewport',
  'components-pagelayout-features--pull-request-page',
  'components-statelabel--default',
  'components-statelabel--playground',
  'components-statelabel-features--issue-opened',
  'components-statelabel-features--pull-opened',
  'components-statelabel-features--small',
  'components-statelabel-features--open',
  'deprecated-components-actionlist--complex-list-inset-variant-story',
  'deprecated-components-actionlist--complex-list-full-variant-story',
])

// dark_dimmed is excluded from color-contrast in the Playwright suite
const CONTRAST_THEMES = [
  'light',
  'light_high_contrast',
  'light_colorblind',
  'light_tritanopia',
  'dark',
  'dark_high_contrast',
  'dark_colorblind',
  'dark_tritanopia',
]

const BASE_RULES: RunOptions['rules'] = {
  'document-title': {
    enabled: false,
  },
  'html-has-lang': {
    enabled: false,
  },
  'landmark-one-main': {
    enabled: false,
  },
  'page-has-heading-one': {
    enabled: false,
  },
  region: {
    enabled: false,
  },
  'avoid-both-disabled-and-aria-disabled': {
    enabled: true,
  },
}

axe.configure(axeGithub)

let noTransitions: HTMLStyleElement
beforeAll(() => {
  // Theme changes in place must not expose intermediate colors to axe.
  noTransitions = document.createElement('style')
  noTransitions.textContent = '*, *::before, *::after { transition: none !important; }'
  document.head.appendChild(noTransitions)
})
afterAll(() => {
  noTransitions.remove()
})

const storyModules = import.meta.glob<Record<string, StoryFn | StoryObj> & {default: Meta}>('../src/**/*.stories.tsx')
const storyPaths = Object.keys(storyModules).sort()

function setTheme(theme: string) {
  const colorMode = theme.startsWith('dark') ? 'dark' : 'light'
  const elements = [
    document.body,
    ...document.querySelectorAll<HTMLElement>('[data-color-mode], [data-light-theme], [data-dark-theme]'),
  ]
  for (const element of elements) {
    element.setAttribute('data-color-mode', colorMode)
    element.setAttribute('data-light-theme', theme)
    element.setAttribute('data-dark-theme', theme)
  }
}

function formatViolations(results: AxeResults, label: string) {
  return results.violations.map(violation => {
    const targets = violation.nodes.map(node => node.target.join(' ')).join(', ')
    return `[${label}] ${violation.id}: ${violation.help} (${targets})`
  })
}

async function settle() {
  await document.fonts.ready
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const finite = document.getAnimations().filter(animation => {
    return animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity
  })
  await Promise.race([
    Promise.allSettled(finite.map(animation => animation.finished)),
    new Promise(resolve => setTimeout(resolve, 1000)),
  ])
}

export function defineShard(index: number, total: number) {
  const paths = storyPaths.filter((_, i) => i % total === index)

  for (const path of paths) {
    describe(path.replace('../src/', ''), async () => {
      const stories = composeStories(await storyModules[path]())

      for (const [name, Story] of Object.entries(stories)) {
        const testStory = SKIPPED_STORIES.has(Story.id) ? test.skip : test

        testStory(name, async () => {
          await Story.run()
          await settle()

          const violations = formatViolations(
            await axe.run(document, {
              rules: {
                ...BASE_RULES,
                'color-contrast': {
                  enabled: false,
                },
              },
            }),
            'all rules',
          )

          const skipContrast = Story.id.includes('-dev--') || COLOR_CONTRAST_SKIP.has(Story.id)
          if (!skipContrast) {
            for (const theme of CONTRAST_THEMES) {
              setTheme(theme)
              const results = await axe.run(document, {
                runOnly: ['color-contrast'],
              })
              violations.push(...formatViolations(results, theme))
            }
          }

          if (violations.length > 0) {
            throw new Error(`${violations.length} axe violations\n${violations.join('\n')}`)
          }
        })
      }
    })
  }
}
