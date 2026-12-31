import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'
import {viewports} from '../test-helpers/viewports'

const stories = [
  {
    title: 'Default',
    id: 'components-segmentedcontrol--default',
  },
  {
    title: 'Playground',
    id: 'components-segmentedcontrol--playground',
  },
  {
    title: 'Associated with a Label and Caption',
    id: 'components-segmentedcontrol-features--associated-with-a-label-and-caption',
  },
  {
    title: 'Fullwidth Narrow',
    id: 'components-segmentedcontrol-features--fullwidth-narrow',
  },
  {
    title: 'Fullwidth Regular',
    id: 'components-segmentedcontrol-features--fullwidth-regular',
  },
  {
    title: 'Variant Narrow Action Menu',
    id: 'components-segmentedcontrol-features--variant-narrow-action-menu',
  },
  {
    title: 'Variant Narrow Action Menu With Action',
    id: 'components-segmentedcontrol-features--variant-narrow-action-menu-with-action',
  },
  {
    title: 'Variant Narrow Hide Labels',
    id: 'components-segmentedcontrol-features--variant-narrow-hide-labels',
  },
  {
    title: 'Variant Subtle',
    id: 'components-segmentedcontrol-features--variant-subtle',
  },
  {
    title: 'Controlled',
    id: 'components-segmentedcontrol-features--controlled',
  },
  {
    title: 'Fullwidth',
    id: 'components-segmentedcontrol-features--fullwidth-all',
  },
  {
    title: 'Icon Only',
    id: 'components-segmentedcontrol-features--icon-only',
  },
  {
    title: 'With Icons',
    id: 'components-segmentedcontrol-features--with-icons',
  },
  {
    title: 'With Counter Labels',
    id: 'components-segmentedcontrol-features--with-counter-labels',
  },
  {
    title: 'SegmentedControlButton Playground',
    id: 'components-segmentedcontrol-segmentedcontrol-button--playground',
  },
  {
    title: 'SegmentedControlIconButton Playground',
    id: 'components-segmentedcontrol-segmentedcontrol-iconbutton--playground',
  },
  {
    title: 'Dev: With Css',
    id: 'components-segmentedcontrol-dev--with-css',
  },
  {
    title: 'With Disabled Buttons',
    id: 'components-segmentedcontrol-examples--with-disabled-buttons',
  },
] as const

test.describe('SegmentedControl', () => {
  test('aligns the polyfilled action tooltip in a scrolled container @aat', async ({page}) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
    })
    await page.setViewportSize({width: 1000, height: 650})
    await visit(page, {id: 'components-segmentedcontrol-features--variant-narrow-action-menu-with-action'})
    // Exercise a positioned containing block instead of the polyfill's fixed viewport default.
    await page.addStyleTag({
      content: `[popover].\\:popover-open {
        display: block;
        position: absolute;
        inset: var(--tooltip-top) auto auto var(--tooltip-left);
      }`,
    })

    await page.locator('#storybook-root').evaluate(root => {
      Object.assign(root.style, {position: 'relative', overflow: 'auto', height: '260px'})
      const spacer = document.createElement('div')
      spacer.style.height = '450px'
      root.prepend(spacer)
      root.append(spacer.cloneNode())
      root.scrollTop = 370
    })

    const action = page.getByRole('button', {name: 'Add view', exact: true})
    const tooltip = page.locator('[data-component="Tooltip"].\\:popover-open')
    await page.getByRole('button', {name: 'Done', exact: true}).focus()
    await page.keyboard.press('Tab')
    await expect(action).toBeFocused()
    await expect(tooltip).toBeVisible()

    const expectAligned = async () => {
      const triggerBox = (await action.boundingBox())!
      const tooltipBox = (await tooltip.boundingBox())!
      expect(Math.abs(tooltipBox.x + tooltipBox.width / 2 - triggerBox.x - triggerBox.width / 2)).toBeLessThan(1)
      expect(Math.abs(tooltipBox.y - triggerBox.y - triggerBox.height - 4)).toBeLessThan(1)
    }

    await expectAligned()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', {name: 'New view 1', exact: true})).toBeVisible()
    await expect(action).toBeFocused()
    await expectAligned()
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

            if (story.title.includes('Narrow')) {
              // Set viewport to narrow
              await page.setViewportSize({width: viewports['primer.breakpoint.sm'], height: 768})
            }

            // Default state
            await expect(page).toHaveScreenshot(`SegmentedControl.${story.title}.${theme}.png`)

            if (story.title === 'Default') {
              // Focus state
              await page.keyboard.press('Tab')
              await expect(page).toHaveScreenshot(`SegmentedControl.${story.title}.${theme}.focus.png`)

              // Middle Button Focus state
              await page.keyboard.press('Tab')
              await page.keyboard.press('Enter')
              await page.keyboard.press('Shift+Tab')
              await expect(page).toHaveScreenshot(`SegmentedControl.${story.title}.${theme}.middle.selected.focus.png`)
            }

            if (story.title === 'Variant Narrow Action Menu With Action') {
              await page.setViewportSize({width: viewports['primer.breakpoint.xs'], height: 768})
              await page.locator('[data-component="ActionMenu.Button"]').click()
              await expect(page).toHaveScreenshot(`SegmentedControl.${story.title}.${theme}.menu.png`)
            }
          })
        })
      }
    })
  }
})
