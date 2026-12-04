import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'
import {viewports} from '../test-helpers/viewports'

const stories: Array<{title: string; id: string; viewports?: Array<keyof typeof viewports>}> = [
  {
    title: 'Default',
    id: 'components-banner--default',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'Critical',
    id: 'components-banner-features--critical',
  },
  {
    title: 'Dismiss',
    id: 'components-banner-features--dismiss',
  },
  {
    title: 'Dismiss With Actions',
    id: 'components-banner-features--dismiss-with-actions',
  },
  {
    title: 'Info',
    id: 'components-banner-features--info',
  },
  {
    title: 'Success',
    id: 'components-banner-features--success',
  },
  {
    title: 'Upsell',
    id: 'components-banner-features--upsell',
  },
  {
    title: 'Warning',
    id: 'components-banner-features--warning',
  },
  {
    title: 'WithActions',
    id: 'components-banner-features--with-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'WithHiddenTitle',
    id: 'components-banner-features--with-hidden-title',
  },
  {
    title: 'WithHiddenTitleAndActions',
    id: 'components-banner-features--with-hidden-title-and-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'DismissibleWithHiddenTitleAndActions',
    id: 'components-banner-features--dismissible-with-hidden-title-and-actions',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'DismissibleWithHiddenTitleAndSecondaryAction',
    id: 'components-banner-features--dismissible-with-hidden-title-and-secondary-action',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'InSidebar',
    id: 'components-banner-examples--in-sidebar',
  },
  {
    title: 'Multiline',
    id: 'components-banner-examples--multiline',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'ActionsInline',
    id: 'components-banner-features--actions-layout-inline',
    viewports: ['primer.breakpoint.xs'],
  },
  {
    title: 'ActionsStacked',
    id: 'components-banner-features--actions-layout-stacked',
  },
  {
    title: 'FlushInsideDialog',
    id: 'components-banner-features--flush-inside-dialog',
  },
]

test.describe('Banner', () => {
  test.describe('Icon alignment', () => {
    const examples = [
      {title: 'Default', id: 'components-banner--default'},
      {
        title: 'Wrapped compact heading',
        id: 'components-banner--playground',
        args: {title: 'A long banner heading that wraps onto multiple lines', layout: 'compact'},
      },
      {title: 'Hidden title', id: 'components-banner-features--with-hidden-title'},
      {title: 'Hidden title with actions', id: 'components-banner-features--with-hidden-title-and-actions'},
      {title: 'Custom icon', id: 'components-banner-features--custom-icon'},
    ]

    for (const example of examples) {
      for (const width of [320, 1012]) {
        test(`${example.title} at ${width}px @vrt`, async ({page}) => {
          await page.setViewportSize({width, height: 768})
          await visit(page, example)

          const banners = page.getByRole('region')
          await expect(banners).not.toHaveCount(0)

          for (const banner of await banners.all()) {
            const offset = await banner.evaluate(element => {
              const icon = element.querySelector('[data-component="Banner.Icon"] svg')
              const content = element.querySelector(
                element.hasAttribute('data-title-hidden')
                  ? '[data-component="Banner.Description"]'
                  : '[data-component="Banner.Title"]',
              )

              if (!icon || !content) {
                throw new Error('Expected a banner icon and visible content')
              }

              const iconBounds = icon.getBoundingClientRect()
              const contentBounds = content.getBoundingClientRect()
              const lineHeight = Number.parseFloat(getComputedStyle(content).lineHeight)

              return iconBounds.top + iconBounds.height / 2 - (contentBounds.top + lineHeight / 2)
            })

            expect(Math.abs(offset)).toBeLessThan(0.1)
          }
        })
      }
    }
  })

  for (const story of stories) {
    test.describe(story.title, () => {
      for (const theme of themes) {
        test.describe(theme, () => {
          test('default @vrt', async ({page}) => {
            await visit(page, {
              id: story.id,
              globals: {
                colorScheme: theme,
              },
            })

            // Default state
            await expect(page).toHaveScreenshot(`Banner.${story.title}.${theme}.png`)
          })
        })
      }

      if (story.viewports) {
        for (const name of story.viewports) {
          test(`${name} @vrt`, async ({page}) => {
            await visit(page, {
              id: story.id,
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
