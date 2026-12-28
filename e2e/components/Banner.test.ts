import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'
import {viewports} from '../test-helpers/viewports'

const stories: Array<{title: string; id: string; viewports?: Array<keyof typeof viewports>}> = [
  {
    title: 'Default',
    id: 'experimental-components-banner--default',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'Critical',
    id: 'experimental-components-banner-features--critical',
  },
  {
    title: 'Dismiss',
    id: 'experimental-components-banner-features--dismiss',
  },
  {
    title: 'Dismiss With Actions',
    id: 'experimental-components-banner-features--dismiss-with-actions',
  },
  {
    title: 'Info',
    id: 'experimental-components-banner-features--info',
  },
  {
    title: 'Success',
    id: 'experimental-components-banner-features--success',
  },
  {
    title: 'Upsell',
    id: 'experimental-components-banner-features--upsell',
  },
  {
    title: 'Warning',
    id: 'experimental-components-banner-features--warning',
  },
  {
    title: 'WithActions',
    id: 'experimental-components-banner-features--with-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'WithHiddenTitle',
    id: 'experimental-components-banner-features--with-hidden-title',
  },
  {
    title: 'WithHiddenTitleAndActions',
    id: 'experimental-components-banner-features--with-hidden-title-and-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'DismissibleWithHiddenTitleAndActions',
    id: 'experimental-components-banner-features--dismissible-with-hidden-title-and-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'DismissibleWithHiddenTitleAndSecondaryAction',
    id: 'experimental-components-banner-features--dismissible-with-hidden-title-and-secondary-action',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'InSidebar',
    id: 'experimental-components-banner-examples--in-sidebar',
  },
  {
    title: 'Multiline',
    id: 'experimental-components-banner-examples--multiline',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'ActionsInline',
    id: 'experimental-components-banner-features--actions-layout-inline',
    viewports: ['primer.breakpoint.xs'],
  },
  {
    title: 'ActionsStacked',
    id: 'experimental-components-banner-features--actions-layout-stacked',
  },
  {
    title: 'FlushInsideDialog',
    id: 'experimental-components-banner-features--flush-inside-dialog',
  },
]

test.describe('Banner', () => {
  for (const viewport of ['default', 'primer.breakpoint.xs'] as const) {
    for (const enabled of [false, true]) {
      test(`stable rollout parity ${viewport} flag ${enabled ? 'on' : 'off'} @vrt`, async ({page}) => {
        if (viewport !== 'default') {
          await page.setViewportSize({width: viewports[viewport], height: 667})
        }

        await visit(page, {
          id: 'components-banner--default',
          globals: {
            colorScheme: 'light',
            featureFlags: {primer_react_banner_parts: enabled},
          },
        })
        await expect(page.locator('[data-component="Banner.Container"]')).toHaveCount(enabled ? 1 : 0)
        await expect(page).toHaveScreenshot(`Banner.Default.${viewport === 'default' ? 'light' : viewport}.png`)
      })
    }
  }

  for (const api of ['stable', 'experimental'] as const) {
    test.describe(api, () => {
      for (const story of stories) {
        test.describe(story.title, () => {
          for (const theme of themes) {
            test.describe(theme, () => {
              test('default @vrt', async ({page}) => {
                await visit(page, {
                  id: api === 'stable' ? story.id.replace(/^experimental-/, '') : story.id,
                  globals: {
                    colorScheme: theme,
                  },
                })

                // Both APIs are compared with the same baseline to catch visual drift.
                await expect(page).toHaveScreenshot(`Banner.${story.title}.${theme}.png`)
              })
            })
          }

          if (story.viewports) {
            for (const name of story.viewports) {
              test(`${name} @vrt`, async ({page}) => {
                await visit(page, {
                  id: api === 'stable' ? story.id.replace(/^experimental-/, '') : story.id,
                })
                const width = viewports[name]

                await page.setViewportSize({
                  width,
                  height: 667,
                })
                await expect(page).toHaveScreenshot(`Banner.${story.title}.${name}.png`)
              })
            }
          }
        })
      }
    })
  }
})
