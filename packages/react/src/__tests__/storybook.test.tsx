import fs from 'node:fs'
import path from 'node:path'
import {describe, expect, test} from 'vitest'
import glob from 'fast-glob'
import groupBy from 'lodash.groupby'

const ROOT_DIRECTORY = path.resolve(__dirname, '..', '..')

// Components opted into the new story format
// TODO: Remove this allowlist when all components use the new story format
const allowlist = [
  'ActionList',
  'ActionMenu',
  'AnchoredOverlay',
  'Autocomplete',
  'Avatar',
  'AvatarStack',
  'BranchName',
  'Blankslate',
  'Box',
  'Button',
  'Checkbox',
  'CheckboxGroup',
  'ConfirmationDialog',
  'CounterLabel',
  'DataTable',
  'Details',
  'Dialog',
  'Flash',
  'FormControl',
  'Header',
  'Heading',
  'IconButton',
  'FilteredActionList',
  'Link',
  'Octicon',
  'Pagehead',
  'Pagination',
  'ProgressBar',
  'Radio',
  'RadioGroup',
  'RelativeTime',
  'Select',
  'SegmentedControl',
  'Spinner',
  'StateLabel',
  'SubNav',
  'TabNav',
  'Textarea',
  'TextInput',
  'TextInputWithTokens',
  'Tooltip',
  'TreeView',
  'Timeline',
  'ToggleSwitch',
  'Token',
  'UnderlineNav2',
]

const stories = glob
  .sync('src/**/*.stories.tsx', {
    cwd: ROOT_DIRECTORY,
  })
  // Filter out deprecated stories
  .filter(file => !file.includes('deprecated'))
  .filter(file =>
    allowlist.some(
      component => file.includes(`/${component}.stories.tsx`) || file.includes(`/${component}.features.stories.tsx`),
    ),
  )
  .map(file => {
    const filepath = path.join(ROOT_DIRECTORY, file)
    const source = fs.readFileSync(filepath, 'utf8')
    const type = path.basename(filepath, '.stories.tsx').endsWith('features') ? 'feature' : 'default'
    const name = type === 'feature' ? path.basename(file, '.features.stories.tsx') : path.basename(file, '.stories.tsx')

    return {
      name,
      source,
      type,
      relativeFilepath: path.relative(ROOT_DIRECTORY, filepath),
    }
  })

const components = Object.entries(
  groupBy(stories, ({name}) => {
    return name
  }),
)

describe.each(components)('%s', (_component, stories) => {
  for (const {source, type, relativeFilepath} of stories) {
    const title = source.match(/\btitle:\s*['"]([^'"]+)['"]/i)?.[1]

    describe(`${title} (${relativeFilepath})`, () => {
      test('title follows naming convention', () => {
        const defaultTitlePattern = /Components\/\w+/
        const featureTitlePattern = /Components\/\w+\/Features/

        expect(title).toMatch(type === 'default' ? defaultTitlePattern : featureTitlePattern)
      })

      if (type === 'default') {
        test('exports a Default story', () => {
          expect(source).toMatch(/export const Default(?:\s*:\s*[^=\n]+)?\s*=/)
        })

        test('Default story does not have `args`', () => {
          expect(getDefaultStorySource(source)).not.toMatch(/\bargs\s*:/)
        })

        test('Default story does not have `argTypes`', () => {
          expect(getDefaultStorySource(source)).not.toMatch(/\bargTypes\s*:/)
        })

        test('only exports Default, DefaultWithParts, and Playground stories', () => {
          const storyExports = [...source.matchAll(/export const (\w+)(?:\s*:\s*[^=\n]+)?\s*=/g)].map(
            ([, name]) => name,
          )
          for (const name of storyExports) {
            expect(/^Default$|^DefaultWithParts$|^(.*)Playground$|^default$/.test(name)).toBe(true)
          }
        })
      }
    })
  }
})

const jsonFiles = glob
  .sync('src/**/*.docs.json', {
    cwd: ROOT_DIRECTORY,
  })
  .filter(filepath => {
    // Deprecated components share names with allowlisted components but do not have stories
    if (filepath.startsWith('src/deprecated/')) {
      return false
    }
    const name = path.basename(filepath, '.docs.json')
    return allowlist.includes(name)
  })

describe.each(jsonFiles)('%s', filepath => {
  test('has a corresponding .stories.tsx file', () => {
    const storyFilepath = path.join(ROOT_DIRECTORY, filepath.replace('.docs.json', '.stories.tsx'))
    expect(fs.existsSync(storyFilepath)).toBe(true)
  })
})

function getDefaultStorySource(source: string) {
  const defaultStory = source.match(/export const Default\s*=[\s\S]*?(?=\nexport const |\n$)/)
  return defaultStory?.[0] ?? ''
}
