import {copyFileSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {expect, test, type Page, type TestInfo} from '@playwright/test'
import sharp from 'sharp'
import {matrix, serialize} from '../../e2e/test-helpers/matrix'
import {visit} from '../../e2e/test-helpers/storybook'

interface Story {
  name: string
  id: string
  args?: Record<string, string>
  globals?: {colorScheme: string}
}

const mixed: Story[] = [
  ['Heading-Default', 'components-heading--default'],
  ['InlineMessage-Multiline-dark', 'experimental-components-inlinemessage-features--multiline', 'dark'],
  ['StateLabel-Issue-Opened-dark-dimmed', 'components-statelabel-features--issue-opened', 'dark_dimmed'],
  ['Timeline-Default-light', 'components-timeline--default', 'light'],
  ['Label-Danger-light-high-contrast', 'components-label-features--danger', 'light_high_contrast'],
  ['Flash-Success-dark-high-contrast', 'deprecated-components-flash-features--success', 'dark_high_contrast'],
].map(([name, id, theme]) => ({name, id, globals: theme ? {colorScheme: theme} : undefined}))

// Match e2e/components/Stack.test.ts, including Playwright's sanitized reference names.
const stack = matrix({
  align: ['stretch', 'start', 'center', 'end', 'baseline'],
  direction: ['horizontal', 'vertical'],
  gap: ['none', 'normal'],
  justify: ['start', 'center', 'end', 'space-around', 'space-evenly'],
  padding: ['none', 'normal'],
  wrap: ['wrap', 'nowrap'],
}).map(args => ({
  name: `Stack.${serialize(args)}`.replace(/[^a-zA-Z0-9-]+/g, '-'),
  id: 'components-stack--playground',
  args,
}))

const width = 1012
const height = 768
const stackRun = process.env.BENCHMARK_STACK === 'true'
const linux = process.platform === 'linux'
const size = stackRun ? 4 : mixed.length
const grid = {width: width * 2, height: height * (size / 2)}

async function visitGrid(page: Page, cases: Story[]) {
  await page.setViewportSize(grid)
  const urls = cases.map(({id, args, globals}) => {
    const params = new URLSearchParams({id, viewMode: 'story'})
    if (args)
      params.set(
        'args',
        Object.entries(args)
          .map(([key, value]) => `${key}:${value}`)
          .join(';'),
      )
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

async function prepare(cases: Story[], name: string, info: TestInfo, page?: Page) {
  mkdirSync(info.project.snapshotDir, {recursive: true})
  const tiles = []
  for (const [i, story] of cases.entries()) {
    const input = info.snapshotPath(`${story.name}.png`)
    if (linux) {
      const directory = `${story.name.split('-')[0]}.test.ts-snapshots`
      copyFileSync(resolve('.playwright/snapshots/components', directory, `${story.name}-linux.png`), input)
    } else if (page) {
      // Local smoke tests have no checked-in macOS baselines.
      await visit(page, story)
      await page.screenshot({path: input, animations: 'disabled', caret: 'hide'})
    } else {
      throw new Error('Local reference capture needs a page')
    }
    tiles.push({input, left: (i % 2) * width, top: Math.floor(i / 2) * height})
  }
  await sharp({create: {...grid, channels: 4, background: 'white'}})
    .composite(tiles)
    .png()
    .toFile(info.snapshotPath(name))
}

const batches = linux ? (stackRun ? stack.length / size : 32) : 2
for (let i = 0; i < batches; i++) {
  const cases = stackRun ? stack.slice(i * size, (i + 1) * size) : mixed
  const name = stackRun ? `stack-grid-${i}.png` : 'grid.png'
  if (stackRun && linux) {
    test(`@prepare compose ${name}`, () => prepare(cases, name, test.info()))
  } else if (stackRun || i === 0) {
    test(`@prepare compare ${name} against individual references`, async ({page}, info) => {
      await prepare(cases, name, info, page)
      await visitGrid(page, cases)
      await expect(page).toHaveScreenshot(name)
    })
  }
  for (const story of cases) {
    test(`@individual ${i} ${story.name}`, async ({page}) => {
      await visit(page, story)
      await expect(page).toHaveScreenshot(`${story.name}.png`)
    })
  }
  test(`@grid ${i}`, async ({page}) => {
    await visitGrid(page, cases)
    await expect(page).toHaveScreenshot(name)
  })
}
