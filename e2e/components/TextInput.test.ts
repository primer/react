import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

test.describe('TextInput', () => {
  test.describe('Parts rollout', () => {
    test('keeps the inset shadow above an opaque custom editor @vrt', async ({page}) => {
      await visit(page, {id: 'experimental-components-textinput-features--custom-editor'})
      const input = page.getByRole('textbox')
      await expect(input).toHaveText('path:src')
      await page.getByText('Enter a valid search expression', {exact: true}).click()
      const group = page.locator('[data-component="TextInput.InputGroup"]')
      await expect(group).not.toHaveAttribute('data-focused')
      const withShadow = await group.screenshot()
      const withoutShadow = await group.screenshot({
        style: '[data-component="TextInput.InputGroup"]::after { box-shadow: none; }',
      })
      expect(withShadow).not.toEqual(withoutShadow)
    })

    for (const id of [
      'components-textinput--default',
      'components-textinput-features--with-leading-visual',
      'components-textinput-features--with-trailing-action',
      'components-textinput-features--error',
    ]) {
      for (const colorScheme of ['light', 'dark']) {
        test(`${id} stays identical in ${colorScheme} @vrt`, async ({page}) => {
          await visit(page, {id, globals: {colorScheme, featureFlags: {primer_react_text_input_parts: false}}})
          const before = await page.screenshot({animations: 'disabled', caret: 'hide'})
          await visit(page, {id, globals: {colorScheme, featureFlags: {primer_react_text_input_parts: true}}})
          expect(await page.screenshot({animations: 'disabled', caret: 'hide'})).toEqual(before)
        })
      }
    }

    for (const id of [
      'experimental-components-textinput--default-with-parts',
      'experimental-components-textinput-features--custom-editor',
      'experimental-components-textinput-features--find-bar',
    ]) {
      test(`${id} accessibility @avt`, async ({page}) => {
        await visit(page, {id})
        await expect(page).toHaveNoViolations()
      })
    }
  })

  test.describe('Default', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput--default',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Default.${theme}.png`)
        })
      })
    }
  })

  test.describe('Block', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--block',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Block.${theme}.png`)
        })
      })
    }
  })

  test.describe('Disabled', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--disabled',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Disabled.${theme}.png`)
        })
      })
    }
  })

  test.describe('Error', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--error',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot({animations: 'disabled'})).toMatchSnapshot(`TextInput.Error.${theme}.png`)
        })
      })
    }
  })

  test.describe('Large', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--large',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Large.${theme}.png`)
        })
      })
    }
  })

  test.describe('Small', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--small',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Small.${theme}.png`)
        })
      })
    }
  })

  test.describe('Success', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--success',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot({animations: 'disabled'})).toMatchSnapshot(`TextInput.Success.${theme}.png`)
        })
      })
    }
  })

  test.describe('Visually Hidden Label', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--visually-hidden-label',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Visually Hidden Label.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Caption', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-caption',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Caption.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Character Limit', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-character-limit',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Character Limit.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Character Limit and Caption', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-character-limit-and-caption',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Character Limit and Caption.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Character Limit Exceeded', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-character-limit-exceeded',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Character Limit Exceeded.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Leading Visual', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-leading-visual',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Leading Visual.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Trailing Action', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-trailing-action',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Trailing Action.${theme}.png`)
        })
      })
    }
  })

  test.describe('With Trailing Icon', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-features--with-trailing-icon',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.With Trailing Icon.${theme}.png`)
        })
      })
    }
  })

  test.describe('Dev: With CSS', () => {
    for (const theme of themes) {
      test.describe(theme, () => {
        test('default @vrt', async ({page}) => {
          await visit(page, {
            id: 'components-textinput-dev--with-css',
            globals: {
              colorScheme: theme,
            },
          })

          // Default state
          expect(await page.screenshot()).toMatchSnapshot(`TextInput.Dev.WithCSS.${theme}.png`)
        })
      })
    }
  })
})
