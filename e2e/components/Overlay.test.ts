import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Default',
    id: 'private-components-overlay--default',
  },
  {
    title: 'Playground',
    id: 'private-components-overlay--playground',
  },
  {
    title: 'Dialog Overlay',
    id: 'private-components-overlay-features--dialog-overlay',
  },
  {
    title: 'Dropdown Overlay',
    id: 'private-components-overlay-features--dropdown-overlay',
  },
  {
    title: 'Memex Issue Overlay',
    id: 'private-components-overlay-features--memex-issue-overlay',
  },
  {
    title: 'Memex Nested Overlays',
    id: 'private-components-overlay-features--memex-nested-overlays',
  },
  {
    title: 'Nested Overlays',
    id: 'private-components-overlay-features--nested-overlays',
  },
  {
    title: 'Overlay On Top Of Overlay',
    id: 'private-components-overlay-features--overlay-on-top-of-overlay',
  },
  {
    title: 'Positioned Overlays',
    id: 'private-components-overlay-features--positioned-overlays',
  },
  {
    title: 'Setting Max Height',
    id: 'private-components-overlay-features--setting-max-height',
  },
] as const

test.describe('Overlay ', () => {
  test('preserves its outline in forced colors when focused @aat', async ({page}) => {
    await page.emulateMedia({forcedColors: 'active'})
    await visit(page, {
      id: 'private-components-overlay--playground',
      args: {open: true},
    })

    const overlay = page.getByRole('dialog', {name: 'Sample overlay'})
    await overlay.evaluate(element => element.setAttribute('tabindex', '-1'))
    await overlay.focus()
    await expect(overlay).toBeFocused()
    await expect(overlay).toHaveCSS('outline-style', 'solid')
    await expect(overlay).toHaveCSS('outline-width', '1px')

    const closeButton = page.getByRole('button', {name: 'Close'})
    await closeButton.focus()
    await expect(closeButton).toBeFocused()
    await expect(overlay).toHaveCSS('outline-style', 'solid')
    await expect(overlay).toHaveCSS('outline-width', '1px')

    await page.emulateMedia({forcedColors: 'none'})
    await overlay.focus()
    await expect(overlay).toBeFocused()
    await expect(overlay).toHaveCSS('outline-style', 'none')
  })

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
              args: {
                open: true,
              },
            })

            await expect(page).toHaveScreenshot(`Overlay.${story.title}.${theme}.png`, {animations: 'disabled'})
          })

          test('axe @aat', async ({page}) => {
            await visit(page, {
              id: story.id,
              globals: {
                colorScheme: theme,
              },
              args: {
                open: true,
              },
            })

            await expect(page).toHaveNoViolations()
          })
        })
      }
    })
  }
})
