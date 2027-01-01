import {copyFileSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {expect, test, type Page} from '@playwright/test'
import sharp from 'sharp'
import {visit} from '../../e2e/test-helpers/storybook'

const cases = [
  ['Heading-Default', 'components-heading--default'],
  ['InlineMessage-Multiline-dark', 'experimental-components-inlinemessage-features--multiline', 'dark'],
  ['StateLabel-Issue-Opened-dark-dimmed', 'components-statelabel-features--issue-opened', 'dark_dimmed'],
  ['Timeline-Default-light', 'components-timeline--default', 'light'],
  ['Label-Danger-light-high-contrast', 'components-label-features--danger', 'light_high_contrast'],
  ['Flash-Success-dark-high-contrast', 'deprecated-components-flash-features--success', 'dark_high_contrast'],
].map(([name, id, theme]) => ({name, id, globals: theme ? {colorScheme: theme} : undefined}))

const width = 1012
const height = 768
const grid = {width: width * 2, height: height * 3}

async function visitGrid(page: Page) {
  await page.setViewportSize(grid)
  const urls = cases.map(({id, globals}) => {
    const params = new URLSearchParams({id, viewMode: 'story'})
    if (globals) params.set('globals', `colorScheme:${globals.colorScheme}`)
    return `/iframe?${params}`
  })
  await page.route('**/grid', route =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0;display:grid;grid-template-columns:repeat(2,1fr)}iframe{border:0}</style>',
    }),
  )
  await page.goto('/grid')
  await page.evaluate(
    ({urls, width, height}) =>
      Promise.all(
        urls.map(src => {
          const frame = document.createElement('iframe')
          frame.width = String(width)
          frame.height = String(height)
          frame.src = src
          const ready = new Promise<void>(done => frame.addEventListener('load', () => done(), {once: true}))
          document.body.append(frame)
          return ready
        }),
      ),
    {urls, width, height},
  )
  const children = page.mainFrame().childFrames()
  expect(children).toHaveLength(cases.length)
  await Promise.all(
    children.map(async frame => {
      await frame.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
      await frame.waitForSelector('#storybook-root > *', {state: 'attached'})
      await frame.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images, image => image.decode()))
      })
    }),
  )
}

test('@prepare compare a live grid against the six individual references', async ({page}, info) => {
  mkdirSync(info.project.snapshotDir, {recursive: true})
  const tiles = []
  for (const [i, story] of cases.entries()) {
    const input = info.snapshotPath(`${story.name}.png`)
    if (process.platform === 'linux') {
      const directory = `${story.name.split('-')[0]}.test.ts-snapshots`
      copyFileSync(resolve('.playwright/snapshots/components', directory, `${story.name}-linux.png`), input)
    } else {
      // Local smoke tests have no checked-in macOS baselines.
      await visit(page, story)
      await page.screenshot({path: input, animations: 'disabled', caret: 'hide'})
    }
    tiles.push({input, left: (i % 2) * width, top: Math.floor(i / 2) * height})
  }
  await sharp({create: {...grid, channels: 4, background: 'white'}})
    .composite(tiles)
    .png()
    .toFile(info.snapshotPath('grid.png'))
  await visitGrid(page)
  await expect(page).toHaveScreenshot('grid.png')
})

const batches = process.platform === 'linux' ? 32 : 2
for (let i = 0; i < batches; i++) {
  for (const story of cases) {
    test(`@individual ${i} ${story.name}`, async ({page}) => {
      await visit(page, story)
      await expect(page).toHaveScreenshot(`${story.name}.png`)
    })
  }
  test(`@grid ${i}`, async ({page}) => {
    await visitGrid(page)
    await expect(page).toHaveScreenshot('grid.png')
  })
}
