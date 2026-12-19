import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Danger',
    id: 'components-button-features--danger',
  },
  {
    title: 'Default',
    id: 'components-button--default',
  },
  {
    title: 'Disabled',
    id: 'components-button-features--disabled',
  },
  {
    title: 'Invisible',
    id: 'components-button-features--invisible',
  },
  {
    title: 'Link',
    id: 'components-button-features--link',
  },
  {
    title: 'Leading Visual',
    id: 'components-button-features--leading-visual',
  },
  {
    title: 'Medium',
    id: 'components-button-features--medium',
  },
  {
    title: 'Primary',
    id: 'components-button-features--primary',
  },
  {
    title: 'Small',
    id: 'components-button-features--small',
  },
  {
    title: 'Trailing Action',
    id: 'components-button-features--trailing-action',
  },
  {
    title: 'Trailing Counter',
    id: 'components-button-features--trailing-counter',
  },
  {
    title: 'Trailing Visual',
    id: 'components-button-features--trailing-visual',
  },
  {
    title: 'Inactive',
    id: 'components-button-features--inactive',
  },
  {
    title: 'Loading',
    id: 'components-button-features--loading',
  },
  {
    title: 'Loading With Leading Visual',
    id: 'components-button-features--loading-with-leading-visual',
  },
  {
    title: 'Loading With Trailing Visual',
    id: 'components-button-features--loading-with-trailing-visual',
  },
  {
    title: 'Loading With Trailing Action',
    id: 'components-button-features--loading-with-trailing-action',
  },
  {
    title: 'Dev Invisible Variants',
    id: 'components-button-dev--invisible-variants',
  },
  {
    title: 'Aria Expanded Buttons',
    id: 'components-button-features--expanded-button',
  },
  {
    title: 'Dev Disabled Variants',
    id: 'components-button-dev--disabled-button-variants',
  },
  {
    title: 'Trailing Counter No Text',
    id: 'components-button-features--trailing-counter-with-no-text',
  },
  {
    title: 'Keybinding Hint',
    id: 'components-button-features--keybinding-hint-basic',
  },
  {
    title: 'Keybinding Hint All Variants',
    id: 'components-button-features--keybinding-hint-all-variants',
  },
  {
    title: 'Keybinding Hint All Sizes',
    id: 'components-button-features--keybinding-hint-all-sizes',
  },
  {
    title: 'Keybinding Hint With Leading Visual',
    id: 'components-button-features--keybinding-hint-with-leading-visual',
  },
  {
    title: 'Dev Link Variant With Underline Preference',
    id: 'components-button-dev--link-variant-with-underline-preference',
  },
] as const

test.describe('Button', () => {
  test('disabled variants reflow at 320 pixels @aat', async ({page}) => {
    await page.setViewportSize({width: 320, height: 256})
    await visit(page, {id: 'components-button-features--disabled'})

    for (const name of ['Default', 'Primary', 'Danger', 'Invisible']) {
      const button = page.getByRole('button', {name, exact: true})
      await expect(button).toBeDisabled()
      await expect(button).toBeVisible()
    }

    const hasHorizontalOverflow = await page.evaluate(() => {
      const {clientWidth, scrollWidth} = document.documentElement
      return scrollWidth > clientWidth
    })
    expect(hasHorizontalOverflow).toBe(false)
  })

  for (const {id, name} of [
    {id: 'components-button-features--trailing-counter-with-no-text', name: '3 comments'},
    {id: 'components-button-features--trailing-counter-with-human-format', name: '3.2k comments'},
  ]) {
    test(`icon-only counter example includes the count in its name (${name}) @aat`, async ({page}) => {
      await visit(page, {id})
      await expect(page.getByRole('button')).toHaveAccessibleName(name)
    })
  }

  test('link variant limits visual button underlines to the label', async ({page}) => {
    await visit(page, {
      id: 'components-button-dev--link-variant-with-underline-preference',
    })

    const button = (preference: 'on' | 'off', hasVisual: boolean) => {
      const visual = page.locator(
        '[data-component="leadingVisual"], [data-component="trailingVisual"], [data-component="trailingAction"]',
      )
      const preferenceButton = page
        .locator(`[data-a11y-link-underlines="${preference === 'on'}"]`)
        .getByRole('button', {name: `Underline pref ${preference}`})

      return preferenceButton.filter(hasVisual ? {has: visual} : {hasNot: visual})
    }

    const preferenceOnTextButton = button('on', false)
    await expect(preferenceOnTextButton).toHaveCSS('text-decoration-line', 'underline')
    await preferenceOnTextButton.hover()
    await expect(preferenceOnTextButton).toHaveCSS('text-decoration-line', 'none')
    await page.mouse.move(0, 0)

    const preferenceOnVisualButton = button('on', true)
    const preferenceOnVisualLabel = preferenceOnVisualButton.locator('[data-component="text"]')
    await expect(preferenceOnVisualButton).toHaveCSS('text-decoration-line', 'none')
    await expect(preferenceOnVisualButton).toHaveCSS('background-image', 'none')
    await expect(preferenceOnVisualLabel).toHaveCSS('text-decoration-line', 'underline')
    await expect(preferenceOnVisualLabel).toHaveCSS('text-underline-offset', '2px')
    await preferenceOnVisualButton.hover()
    await expect(preferenceOnVisualLabel).toHaveCSS('text-decoration-line', 'none')

    await preferenceOnVisualButton.evaluate(element => element.setAttribute('aria-disabled', 'true'))
    await expect(preferenceOnVisualLabel).toHaveCSS('text-decoration-line', 'underline')

    await preferenceOnVisualButton.evaluate(element => {
      element.removeAttribute('aria-disabled')
      element.setAttribute('data-inactive', 'true')
    })
    await expect(preferenceOnVisualLabel).toHaveCSS('text-decoration-line', 'underline')
    await page.mouse.move(0, 0)

    const preferenceOffTextButton = button('off', false)
    await expect(preferenceOffTextButton).toHaveCSS('text-decoration-line', 'none')
    await preferenceOffTextButton.hover()
    await expect(preferenceOffTextButton).toHaveCSS('text-decoration-line', 'underline')
    await page.mouse.move(0, 0)

    const preferenceOffVisualButton = button('off', true)
    const preferenceOffVisualLabel = preferenceOffVisualButton.locator('[data-component="text"]')
    await expect(preferenceOffVisualButton).toHaveCSS('text-decoration-line', 'none')
    await expect(preferenceOffVisualButton).toHaveCSS('background-image', 'none')
    await expect(preferenceOffVisualLabel).toHaveCSS('text-decoration-line', 'none')
    await preferenceOffVisualButton.hover()
    await expect(preferenceOffVisualLabel).toHaveCSS('text-decoration-line', 'underline')

    await preferenceOffVisualButton.evaluate(element => element.setAttribute('aria-disabled', 'true'))
    await expect(preferenceOffVisualLabel).toHaveCSS('text-decoration-line', 'none')

    await preferenceOffVisualButton.evaluate(element => {
      element.removeAttribute('aria-disabled')
      element.setAttribute('data-inactive', 'true')
    })
    await expect(preferenceOffVisualLabel).toHaveCSS('text-decoration-line', 'none')
  })

  test('only adjusts the last keybinding hint in a sequence @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-sequence',
    })

    const chords = page.locator('[data-component="trailingVisual"] [data-kbd-chord]')

    await expect(chords).toHaveCount(2)
    await expect(chords.first()).toHaveCSS('margin-inline-end', '0px')
    await expect(chords.last()).toHaveCSS('margin-inline-end', '-6px')
  })

  test('only offsets the final separately wrapped keybinding hint @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-separate-hints',
    })

    const chords = page.locator('[data-component="trailingVisual"] [data-kbd-chord]')

    await expect(chords).toHaveCount(2)
    await expect(chords.first()).toHaveCSS('margin-inline-end', '0px')
    await expect(chords.last()).toHaveCSS('margin-inline-end', '-6px')
  })

  test('offsets a keybinding hint inside nested wrappers @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-nested-wrappers',
    })

    const chord = page.locator('[data-component="trailingVisual"] [data-kbd-chord]')

    await expect(chord).toHaveCount(1)
    await expect(chord).toHaveCSS('margin-inline-end', '-6px')
  })

  test('preserves keybinding hint spacing with visually hidden siblings @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-with-hidden-siblings',
    })

    const trailingVisual = page.locator('[data-component="trailingVisual"]')
    const directHint = trailingVisual.locator(':scope > [data-component="KeybindingHint"]')
    const chord = directHint.locator('[data-kbd-chord]')

    await expect(directHint).toHaveCount(1)
    await expect(chord).toHaveCount(1)
    await expect(chord).toHaveCSS('margin-inline-end', '-6px')
  })

  test('preserves normal spacing when a trailing action follows a keybinding hint @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-with-trailing-action',
    })

    const button = page.locator('[data-component="Button"]')
    const chord = button.locator('[data-component="trailingVisual"] [data-kbd-chord]')
    const trailingAction = button.locator('[data-component="trailingAction"]')

    await expect(chord).toHaveCount(1)
    await expect(trailingAction).toHaveCount(1)
    await expect(chord).toHaveCSS('margin-inline-end', '0px')
  })

  test('preserves end spacing for link variant keybinding hints @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-link',
    })

    const button = page.locator('[data-component="Button"][data-variant="link"]')
    const chord = button.locator('[data-kbd-chord]')

    await expect(chord).toHaveCount(1)
    await expect(button).toHaveCSS('padding-inline-end', '0px')
    await expect(chord).toHaveCSS('margin-inline-end', '6px')
  })

  test('preserves end spacing for large link variant keybinding hints @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-link-large',
    })

    const button = page.locator('[data-component="Button"][data-variant="link"]')
    const chord = button.locator('[data-kbd-chord]')

    await expect(button).toHaveAttribute('data-size', 'large')
    await expect(button).toHaveCSS('padding-inline-end', '0px')
    await expect(chord).toHaveCSS('margin-inline-end', '8px')
  })

  test('uses condensed padding for icon-only counter hint @vrt', async ({page}) => {
    await visit(page, {
      id: 'components-button-features--keybinding-hint-icon-only-counter',
    })

    const button = page.locator('[data-component="Button"][data-icon-only-counter="true"]')
    const chord = button.locator('[data-kbd-chord]')

    await expect(button).toHaveCount(1)
    await expect(chord).toHaveCount(1)
    await expect(button).toHaveCSS('padding-inline-end', '8px')
    await expect(chord).toHaveCSS('margin-inline-end', '-2px')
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
            await expect(page).toHaveScreenshot(`Button.${story.title}.${theme}.png`)
          })
        })
      }
    })
  }
})
