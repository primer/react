import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'
import {viewports} from '../test-helpers/viewports'
import {matrix, serialize} from '../test-helpers/matrix'

const stories: Array<{title: string; id: string; viewports?: Array<keyof typeof viewports>}> = [
  {
    title: 'Default',
    id: 'experimental-components-blankslate--default',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'Narrow',
    id: 'experimental-components-blankslate-features--narrow',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'Spacious',
    id: 'experimental-components-blankslate-features--spacious',
    viewports: ['primer.breakpoint.xs', 'primer.breakpoint.sm'],
  },
  {
    title: 'With Border',
    id: 'experimental-components-blankslate-features--with-border',
    viewports: ['primer.breakpoint.sm'],
  },
  {
    title: 'With Primary Action',
    id: 'experimental-components-blankslate-features--with-primary-action',
    viewports: ['primer.breakpoint.sm'],
  },
  {
    title: 'With Link Only',
    id: 'experimental-components-blankslate-features--with-link-only',
    viewports: ['primer.breakpoint.sm'],
  },
  {
    title: 'With Visual',
    id: 'experimental-components-blankslate-features--with-visual',
    viewports: ['primer.breakpoint.sm'],
  },
]

const scenarios = matrix({
  size: ['small', 'medium', 'large'],
  spacious: [true, false],
  border: [true, false],
})

test.describe('Blankslate', () => {
  for (const id of [
    'experimental-components-blankslate-features--custom-elements',
    'experimental-components-blankslate-features--custom-action-target',
    'experimental-components-blankslate-features--custom-action-target-disabled',
    'experimental-components-blankslate-features--render-callback',
  ]) {
    test(`${id} @aat`, async ({page}) => {
      await visit(page, {id})
      await expect(page).toHaveNoViolations()
    })
  }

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
            await expect(page).toHaveScreenshot(`Blankslate.${story.title}.${theme}.png`)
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
            await expect(page).toHaveScreenshot(`Blankslate.${story.title}.${name}.png`)
          })
        }
      }
    })
  }

  for (const scenario of scenarios) {
    const id = serialize(scenario)

    test.describe(id, () => {
      test('default @vrt', async ({page}) => {
        await visit(page, {
          id: 'experimental-components-blankslate--playground',
          args: scenario,
        })

        // Default state
        await expect(page).toHaveScreenshot(`Blankslate.${id}.png`)
      })
    })
  }
})
