import {test, expect} from '@playwright/test'
import {visit} from '../test-helpers/storybook'
import {themes} from '../test-helpers/themes'

const stories = [
  {
    title: 'Default',
    id: 'components-avatar--default',
  },
  {
    title: 'Size',
    id: 'components-avatar-features--size',
  },
  {
    title: 'CSS Size Override Regression',
    id: 'components-avatar-dev--css-size-override-regression',
    expectedSize: 16,
  },
  {
    title: 'Size Responsive',
    id: 'components-avatar-features--size-responsive',
  },
  {
    title: 'Square',
    id: 'components-avatar-features--square',
  },
] as const

test.describe('Avatar', () => {
  for (const story of stories) {
    test.describe(story.title, () => {
      for (const theme of themes) {
        test.describe(theme, () => {
          for (const mode of ['default', 'modern'] as const) {
            test(`${mode} @vrt`, async ({page}) => {
              await visit(page, {
                id: story.id,
                globals: {
                  colorScheme: theme,
                  ...(mode === 'modern' ? {appearance: mode} : {}),
                },
              })

              const avatar = page.locator('[data-component="Avatar"]').first()
              if (mode === 'modern') {
                await expect(avatar).toHaveCSS('box-shadow', /inset/)
              } else {
                await expect(avatar).not.toHaveCSS('box-shadow', /inset/)
              }

              if ('expectedSize' in story) {
                await expect(avatar).toHaveCSS('width', `${story.expectedSize}px`)
                await expect(avatar).toHaveCSS('height', `${story.expectedSize}px`)
              } else {
                const suffix = mode === 'modern' ? '.modern' : ''
                await expect(page).toHaveScreenshot(`Avatar.${story.title}.${theme}${suffix}.png`)
              }
            })
          }
        })
      }
    })
  }
})
