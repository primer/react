import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Default',
    id: 'components-dialog--default',
  },
  {
    title: 'Stress Test',
    id: 'components-dialog-features--stress-test',
  },
  {
    title: 'With Custom Renderers',
    id: 'components-dialog-features--with-custom-renderers',
  },
  {
    title: 'Position bottom',
    id: 'components-dialog-features--bottom-sheet-narrow',
  },
  {
    title: 'Position fullscreen',
    id: 'components-dialog-features--full-screen-narrow',
  },
  {
    title: 'Position sidesheet',
    id: 'components-dialog-features--side-sheet',
  },
  {
    title: 'With Direct Subcomponents',
    id: 'components-dialog-features--with-direct-subcomponents',
  },
  {
    title: 'Align top',
    id: 'components-dialog-features--align-top',
  },
  {
    title: 'Align bottom',
    id: 'components-dialog-features--align-bottom',
  },
] as const

test.describe('Dialog', () => {
  test('With Direct Subcomponents has an accessible name @aat', async ({page}) => {
    await visit(page, {id: 'components-dialog-features--with-direct-subcomponents'})
    await page.getByRole('button', {name: 'Show dialog'}).click()

    await expect(page.getByRole('dialog')).toHaveAccessibleName('My dialog')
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
            if (story.title === 'Default') {
              // Reopen with a real pointer after the story's play function.
              await expect(page.getByRole('dialog')).toBeVisible()
              await page.getByRole('button', {name: 'Close', exact: true}).click()
              await page.getByRole('button', {name: 'Show dialog'}).click()
              await page.getByRole('heading', {name: 'My Dialog'}).click()
              await expect(page.locator('[data-component="Tooltip"]').filter({hasText: 'Close'})).toBeHidden()
            } else if (!(await page.locator('role=dialog').isVisible())) {
              await page.getByRole('button', {name: 'Show dialog'}).click()
            }
            expect(await page.screenshot({animations: 'disabled'})).toMatchSnapshot(
              `Dialog.${story.title}.${theme}.png`,
            )
          })
        })
      }
    })
  }
})
