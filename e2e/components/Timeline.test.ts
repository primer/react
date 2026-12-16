import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Default',
    id: 'components-timeline--default',
  },
  {
    title: 'Clip Sidebar',
    id: 'components-timeline-features--clip-sidebar',
  },
  {
    title: 'Clip Sidebar Start',
    id: 'components-timeline-features--clip-sidebar-start',
  },
  {
    title: 'Clip Sidebar End',
    id: 'components-timeline-features--clip-sidebar-end',
  },
  {
    title: 'Condensed Items',
    id: 'components-timeline-features--condensed-items',
  },
  {
    title: 'Timeline Break',
    id: 'components-timeline-features--timeline-break',
  },
  {
    title: 'Connector After',
    id: 'components-timeline-features--connector-after',
  },
  {
    title: 'Connector Details',
    id: 'components-timeline-features--connector-details',
  },
  {
    title: 'Badge Variants',
    id: 'components-timeline-features--badge-variants',
  },
] as const

test.describe('Timeline', () => {
  for (const story of stories) {
    test.describe(story.title, () => {
      for (const theme of themes) {
        test.describe(theme, () => {
          test('@vrt', async ({page}) => {
            await visit(page, {
              id: story.id,
              globals: {
                colorScheme: theme,
              },
            })

            // Default state
            await expect(page).toHaveScreenshot(`Timeline.${story.title}.${theme}.png`)
          })
        })
      }
    })
  }

  test.describe('With Inline Links', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-timeline-features--with-inline-links',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          await expect(page).toHaveScreenshot(`Timeline.With Inline Links.${theme}.png`)

          // Hover state
          await page
            .getByRole('link', {
              name: 'Monalisa',
            })
            .hover()
          await expect(page).toHaveScreenshot(`Timeline.With Inline Links.${theme}.hover.png`)

          // Focus state
          await page.keyboard.press('Tab')
          await expect(page).toHaveScreenshot(`Timeline.With Inline Links.${theme}.focus.png`)
        })
      })
    }
  })
})
