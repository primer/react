import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Default',
    id: 'components-toggleswitch--default',
  },
  {
    title: 'Checked',
    id: 'components-toggleswitch-features--checked',
  },
  {
    title: 'Checked Disabled',
    id: 'components-toggleswitch-features--checked-disabled',
  },
  {
    title: 'Controlled',
    id: 'components-toggleswitch-features--controlled',
  },
  {
    title: 'Disabled',
    id: 'components-toggleswitch-features--disabled',
  },
  {
    title: 'Label End',
    id: 'components-toggleswitch-features--label-end',
  },
  {
    title: 'Loading',
    id: 'components-toggleswitch-features--loading',
  },
  {
    title: 'Small',
    id: 'components-toggleswitch-features--small',
  },
  {
    title: 'With Caption',
    id: 'components-toggleswitch-features--with-caption',
  },
  {
    title: 'With Custom Labels',
    id: 'components-toggleswitch-features--with-custom-labels',
  },
] as const

test.describe('ToggleSwitch', () => {
  test('Controlled story updates its live status without moving focus @aat', async ({page}) => {
    await visit(page, {id: 'components-toggleswitch-features--controlled'})
    const toggle = page.getByRole('button', {name: 'Notifications', exact: true})
    const status = page.getByRole('status')

    await expect(status).toHaveText('The switch is off')
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()

    await page.keyboard.press('Space')
    await expect(status).toHaveText('The switch is on')
    await expect(toggle).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(status).toHaveText('The switch is off')
    await expect(toggle).toBeFocused()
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

            await expect(page).toHaveScreenshot(`ToggleSwitch.${story.title}.${theme}.png`)
          })
        })
      }
    })
  }
})
