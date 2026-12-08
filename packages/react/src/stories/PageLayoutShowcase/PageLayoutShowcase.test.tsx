import {act, fireEvent, render} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {PageLayoutShowcase} from './PageLayoutShowcase'
import classes from './PageLayoutShowcase.module.css'
import {
  CLOSING_START_MS,
  CLOSING_TRANSITION_MS,
  CLOSING_WORD_INTERVAL_MS,
  closingWords,
  CURSOR_ARRIVAL_MS,
  CURSOR_CLICK_MS,
  CURSOR_START_MS,
  GRID_COMPLETE_MS,
  GRID_DEAL_INTERVAL_MS,
  GRID_CENTER_START_MS,
  GRID_START_MS,
  GRID_SWAP_DURATION_MS,
  GRID_SWAP_START_MS,
  GRID_SWAPS_COMPLETE_MS,
  HERO_COMPLETE_MS,
  HERO_REVEAL_DURATION_MS,
  HERO_START_MS,
  LOGO_COMPLETE_MS,
  LOGO_START_MS,
  LOGO_TRAVEL_MS,
  LOGO_TURN_MS,
  MIGRATION_DURATION_MS,
  primerLogoSrc,
  SHUFFLE_START_MS,
  SHUFFLE_DURATION_MS,
  TITLE_START_MS,
  TITLE_FADE_MS,
  TITLE_TEXT_START_MS,
  TITLE_TEXT_FADE_MS,
  TITLE_TEXT_OUT_MS,
  TITLE_COMPLETE_MS,
  WIPE_COMPLETE_MS,
  WIPE_DURATION_MS,
  WIPE_START_MS,
} from './migrationTimeline'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('migration showcase playback', () => {
  it('fades the grid to a blue-accented title before revealing the same spotlight screenshot', async () => {
    const {container, rerender} = render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))
    const film = container.querySelector(`.${classes.Film}`)
    const backdrop = container.querySelector(`.${classes.TitleTransition}`)
    const title = container.querySelector(`.${classes.LayoutTitle}`)
    const accent = container.querySelector(`.${classes.TitleAccent}`)
    const closingWordsElement = container.querySelector(`.${classes.ClosingWords}`)
    const cursor = container.querySelector(`.${classes.Cursor}`)
    const wipe = container.querySelector(`.${classes.Wipe}`)
    if (!film || !backdrop || !title || !accent || !closingWordsElement || !cursor || !wipe) {
      throw new Error('Missing transition layers')
    }
    const images = Array.from(container.querySelectorAll('img'))
    seek(TITLE_START_MS - 10)
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(backdrop).not.toBeVisible()
    seek(TITLE_START_MS + TITLE_FADE_MS / 2)
    expect(getComputedStyle(backdrop).opacity).toBe('0.5')
    expect(film).toHaveAttribute('data-covered', 'false')
    expect(title).not.toBeVisible()
    expect(cursor).not.toBeVisible()
    expect(wipe).not.toBeVisible()
    seek(TITLE_TEXT_START_MS)
    expect(getComputedStyle(backdrop).opacity).toBe('1')
    expect(getComputedStyle(backdrop).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(film).toHaveAttribute('data-covered', 'true')
    expect(page.getByRole('figure').elements()).toHaveLength(0)
    expect(title).not.toBeVisible()
    seek(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS / 2)
    expect(page.getByRole('heading', {name: 'Build your own layout'}).element()).toBe(title)
    expect(getComputedStyle(title).opacity).toBe('0.5')
    seek(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS)
    expect(getComputedStyle(title).opacity).toBe('1')
    expect(getComputedStyle(title).color).toBe('rgb(31, 35, 40)')
    expect(accent).toHaveTextContent('layout')
    expect(getComputedStyle(accent).color).toBe(getComputedStyle(closingWordsElement).color)
    const bounds = film.getBoundingClientRect()
    const text = title.getBoundingClientRect()
    expect(text.x + text.width / 2).toBeCloseTo(bounds.x + bounds.width / 2, 0)
    expect(text.y + text.height / 2).toBeCloseTo(bounds.y + bounds.height / 2, 0)

    rerender(<PageLayoutShowcase clickTransition />)
    expect(backdrop).not.toBeVisible()
    expect(cursor).toBeVisible()
    expect(wipe).toHaveAttribute('data-visible', 'true')
    expect(getComputedStyle(wipe).backgroundColor).toBe('rgb(255, 255, 255)')
    rerender(<PageLayoutShowcase />)
    expect(title).toBeVisible()
    expect(wipe).not.toBeVisible()
    expect(cursor).not.toBeVisible()
    expect(slider).toHaveValue(String(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS))

    seek(TITLE_TEXT_OUT_MS + TITLE_TEXT_FADE_MS / 2)
    expect(getComputedStyle(title).opacity).toBe('0.5')
    seek(HERO_START_MS)
    expect(title).not.toBeVisible()
    expect(film).toHaveAttribute('data-covered', 'true')
    seek(HERO_START_MS + TITLE_FADE_MS / 2)
    expect(getComputedStyle(backdrop).opacity).toBe('0.5')
    expect(page.getByRole('figure').elements()).toHaveLength(1)
    expect(page.getByRole('figure', {name: 'Pull requests', exact: true}).element()).toBeVisible()
    seek(TITLE_COMPLETE_MS)
    expect(backdrop).not.toBeVisible()
    seek(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS)
    expect(title).toBeVisible()
    seek(GRID_SWAPS_COMPLETE_MS)
    expect(backdrop).not.toBeVisible()
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(Array.from(container.querySelectorAll('img'))).toEqual(images)
  })

  it.each([320, 375, 768])('keeps the title readable and inside a %ipx canvas', async width => {
    const {container} = render(
      <div style={{width}}>
        <PageLayoutShowcase />
      </div>,
    )
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    act(() =>
      fireEvent.change(page.getByRole('slider').element(), {
        target: {value: String(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS)},
      }),
    )
    const title = page.getByRole('heading', {name: 'Build your own layout'}).element()
    const film = container.querySelector(`.${classes.Film}`)
    const closingTitle = container.querySelector(`.${classes.ClosingText}`)
    if (!film || !closingTitle) throw new Error('Missing film or closing title')
    const text = title.getBoundingClientRect()
    const bounds = film.getBoundingClientRect()
    expect(getComputedStyle(title).font).toBe(getComputedStyle(closingTitle).font)
    expect(text.left).toBeGreaterThanOrEqual(bounds.left)
    expect(text.right).toBeLessThanOrEqual(bounds.right)
    expect(text.top).toBeGreaterThanOrEqual(bounds.top)
    expect(text.bottom).toBeLessThanOrEqual(bounds.bottom)
  })

  it.each([
    {start: TITLE_START_MS, layer: 'TitleTransition'},
    {start: TITLE_TEXT_START_MS, layer: 'LayoutTitle'},
    {start: TITLE_TEXT_OUT_MS, layer: 'LayoutTitle'},
    {start: HERO_START_MS, layer: 'TitleTransition'},
  ] as const)('pauses and resumes the title fade at $start on the shared clock', async ({start, layer}) => {
    const {container} = render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const animated = container.querySelector(`.${classes[layer]}`)
    if (!animated) throw new Error('Missing title layer')
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(start)}}))
    let frame: FrameRequestCallback | undefined
    vi.spyOn(performance, 'now').mockReturnValue(0)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frame = callback
      return 42
    })
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const initial = getComputedStyle(animated).opacity
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    act(() => frame?.(100))
    const paused = getComputedStyle(animated).opacity
    expect(paused).not.toBe(initial)
    act(() => fireEvent.click(page.getByRole('button', {name: 'Pause', exact: true}).element()))
    expect(cancel).toHaveBeenCalledWith(42)
    expect(getComputedStyle(animated).opacity).toBe(paused)
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    expect(getComputedStyle(animated).opacity).toBe(paused)
    act(() => frame?.(200))
    expect(getComputedStyle(animated).opacity).not.toBe(paused)
    act(() => frame?.(MIGRATION_DURATION_MS))
    expect(slider).toHaveValue(String(MIGRATION_DURATION_MS))
    expect(page.getByRole('heading', {name: 'Still Primer.'}).element()).toBeVisible()
    expect(page.getByRole('heading', {name: 'Build your own layout'}).elements()).toHaveLength(0)
  })

  it('preserves the original styling through recording and uses a white interstitial', async () => {
    const {container} = render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeEnabled()
    const showcase = page.getByRole('region', {name: 'Page layout migration showcase'}).element()
    const film = container.querySelector(`.${classes.Film}`)
    const wipe = container.querySelector(`.${classes.Wipe}`)
    if (!film || !wipe) throw new Error('Missing showcase layers')
    const canvasBackground = getComputedStyle(film).backgroundColor
    const pageBackground = getComputedStyle(showcase).backgroundColor
    expect(canvasBackground).not.toBe('rgba(0, 0, 0, 0)')
    expect(pageBackground).not.toBe('rgba(0, 0, 0, 0)')
    expect(canvasBackground).not.toBe(pageBackground)
    expect(getComputedStyle(film).backgroundImage).toBe('none')
    expect(getComputedStyle(film).outlineStyle).toBe('none')

    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_COMPLETE_MS)}}))
    const cell = page.getByRole('figure', {name: 'Milestones (screenshot placeholder)'}).element()
    expect(Number.parseFloat(getComputedStyle(cell).borderRadius)).toBeGreaterThan(0)
    expect(getComputedStyle(cell).outlineStyle).toBe('solid')
    expect(getComputedStyle(cell).outlineColor).toBe('rgb(255, 255, 255)')
    expect(getComputedStyle(cell).boxShadow).toBe('none')
    const placeholder = cell.querySelector(`.${classes.Placeholder}`)
    if (!placeholder) throw new Error('Missing screenshot placeholder')
    expect(getComputedStyle(placeholder).textTransform).toBe('none')
    expect(getComputedStyle(placeholder).color).toBe('rgb(255, 255, 255)')
    act(() => fireEvent.change(slider, {target: {value: String(WIPE_COMPLETE_MS)}}))
    expect(getComputedStyle(wipe).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(film).toHaveAttribute('data-covered', 'true')

    act(() => fireEvent.change(slider, {target: {value: String(MIGRATION_DURATION_MS)}}))
    const heading = page.getByRole('heading', {name: 'Still Primer.'}).element()
    const words = heading.querySelector(`.${classes.ClosingWords}`)
    if (!words) throw new Error('Missing closing words')
    expect(getComputedStyle(heading).textTransform).toBe('none')
    expect(getComputedStyle(words).borderBottomStyle).toBe('none')
    expect(getComputedStyle(words).color).not.toBe(getComputedStyle(heading).color)

    await userEvent.click(page.getByRole('button', {name: 'Start clean take'}))
    const countdown = page.getByRole('status', {name: 'Recording starts in 3'}).element()
    expect(getComputedStyle(countdown).backgroundColor).toBe(canvasBackground)
    expect(getComputedStyle(film).backgroundColor).toBe(canvasBackground)
    expect(getComputedStyle(showcase).backgroundColor).toBe(pageBackground)
    await userEvent.keyboard('{Escape}')
    expect(getComputedStyle(film).backgroundColor).toBe(canvasBackground)
    expect(getComputedStyle(showcase).backgroundColor).toBe(pageBackground)
  })

  it('preserves the migration tiles, placeholders, and angled wipes when seeking between scenes', async () => {
    const {container} = render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))
    const wipe = container.querySelector(`.${classes.Wipe}`)
    if (!wipe) throw new Error('Missing wipe')
    const images = Array.from(container.querySelectorAll('img'))
    seek(GRID_COMPLETE_MS)
    expect(page.getByRole('figure', {name: 'Milestones (screenshot placeholder)'}).element()).toHaveTextContent(
      'Screenshot pending',
    )
    expect(page.getByText('One layout to rule them all').elements()).toHaveLength(0)
    expect(page.getByRole('figure', {name: 'Labels (screenshot placeholder)'}).element()).toHaveTextContent(
      'Screenshot pending',
    )
    seek(WIPE_START_MS + WIPE_DURATION_MS / 2)
    expect(wipe).toHaveAttribute('data-direction', 'enter')
    expect(Number.parseFloat(getComputedStyle(wipe, '::before').width)).toBeGreaterThan(0)
    seek(HERO_START_MS + HERO_REVEAL_DURATION_MS / 2)
    expect(wipe).toHaveAttribute('data-direction', 'exit')
    seek(GRID_COMPLETE_MS)
    expect(Array.from(container.querySelectorAll('img'))).toEqual(images)
  })

  it('uses plain text captions that follow the active surface when cells swap', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    act(() => fireEvent.change(page.getByRole('slider').element(), {target: {value: String(GRID_COMPLETE_MS)}}))
    for (const time of [GRID_COMPLETE_MS, GRID_SWAPS_COMPLETE_MS]) {
      act(() => fireEvent.change(page.getByRole('slider').element(), {target: {value: String(time)}}))
      for (const figure of page.getByRole('figure').elements()) {
        const caption = figure.querySelector('figcaption')
        if (!caption) throw new Error('Missing text caption')
        expect(caption).toBeVisible()
        expect(caption.textContent).toBe(figure.getAttribute('data-active-surface'))
        expect(caption.childElementCount).toBe(0)
        expect(getComputedStyle(caption).borderRadius).toBe('0px')
        expect(getComputedStyle(caption).fontWeight).toBe('400')
      }
    }
  })

  it('slides without shuffling by default and can restore the shuffle without resetting playback', async () => {
    const {rerender} = render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const time = String(SHUFFLE_START_MS + SHUFFLE_DURATION_MS / 2)
    act(() => fireEvent.change(page.getByRole('slider').element(), {target: {value: time}}))
    const card = page.getByRole('figure', {name: 'Insights', exact: true}).element()
    expect(getComputedStyle(card).rotate).toBe('0deg')
    rerender(<PageLayoutShowcase shuffle />)
    expect(getComputedStyle(card).rotate).not.toBe('0deg')
    expect(page.getByRole('slider').element()).toHaveValue(time)
    rerender(<PageLayoutShowcase />)
    expect(getComputedStyle(card).rotate).toBe('0deg')
  })

  it('waits for both logo faces to decode even after every screenshot is ready', async () => {
    const finishDecoding: Array<() => void> = []
    vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(function (this: HTMLImageElement) {
      if (this.src !== primerLogoSrc) return Promise.resolve()
      return new Promise<void>(resolve => {
        finishDecoding.push(resolve)
      })
    })
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeDisabled()
    await expect.poll(() => vi.mocked(HTMLImageElement.prototype.decode).mock.calls.length).toBe(9)
    await expect.element(page.getByRole('status')).toHaveTextContent('Preparing images (7/9)')
    expect(finishDecoding).toHaveLength(2)
    await act(async () => finishDecoding[0]())
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeDisabled()
    await expect.element(page.getByRole('status')).toHaveTextContent('Preparing images (8/9)')
    await act(async () => finishDecoding[1]())
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeEnabled()
  })

  it('reports decode failures and retries without leaving playback enabled', async () => {
    const decode = vi.spyOn(HTMLImageElement.prototype, 'decode').mockRejectedValue(new Error('Image decode failed'))
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('alert')).toHaveTextContent('Could not load:')
    await expect.poll(() => decode.mock.calls.length).toBe(9)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeDisabled()
    decode.mockResolvedValue(undefined)
    await userEvent.click(page.getByRole('button', {name: 'Retry images'}))
    await expect.element(page.getByRole('status')).toHaveTextContent('Ready to record')
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  })

  it('reports a logo-only decode failure and retries all image instances', async () => {
    const decode = vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(function (this: HTMLImageElement) {
      return this.src === primerLogoSrc ? Promise.reject(new Error('Logo decode failed')) : Promise.resolve()
    })
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('alert')).toHaveTextContent('Could not load: Primer logo.')
    await expect.poll(() => decode.mock.calls.length).toBe(9)
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeDisabled()
    decode.mockResolvedValue(undefined)
    await userEvent.click(page.getByRole('button', {name: 'Retry images'}))
    await expect.element(page.getByRole('status')).toHaveTextContent('Ready to record')
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeEnabled()
    await expect.poll(() => decode.mock.calls.length).toBe(18)
  })

  it('seeks to both endpoints, pauses, and replays', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    await expect.element(page.getByText('5 scenes / 13 migrated surfaces / 150 BPM / 26.2 seconds')).toBeVisible()
    const slider = page.getByRole('slider')
    await userEvent.click(slider)
    await userEvent.keyboard('{Home}')
    await expect.element(slider).toHaveValue('0')
    await expect.element(page.getByRole('group', {name: 'Migration montage: Opening'})).toBeVisible()
    await userEvent.keyboard('{End}')
    await expect.element(slider).toHaveValue(String(MIGRATION_DURATION_MS))
    await expect.element(slider).toHaveAttribute('aria-valuetext', '26.2 seconds: Still Primer.')
    await expect.element(page.getByRole('group', {name: 'Migration closing: Still Primer.'})).toBeVisible()
    await userEvent.click(page.getByRole('button', {name: 'Replay'}))
    await userEvent.click(page.getByRole('button', {name: 'Pause', exact: true}))
    const pausedAt = slider.element().getAttribute('aria-valuetext')
    await userEvent.keyboard('{Tab}')
    expect(slider.element().getAttribute('aria-valuetext')).toBe(pausedAt)
    await userEvent.click(page.getByRole('button', {name: 'Reset'}))
    await expect.element(slider).toHaveValue('0')
  })

  it('keeps screenshot nodes mounted while seeking between the stack and the labeled grid', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_SWAPS_COMPLETE_MS)}}))
    const pullRequests = page.getByRole('figure', {name: 'Pull requests', exact: true})
    const image = pullRequests.element().querySelector('img')
    expect(image).not.toBeNull()
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    const placeholder = page.getByRole('figure', {name: 'Labels (screenshot placeholder)'})
    await expect.element(placeholder).toHaveTextContent('Screenshot pending')
    const placeholderElement = placeholder.element()
    expect(placeholderElement.querySelector('img')).toBeNull()

    // Seek exact scene boundaries without waiting for real-time playback.
    act(() => fireEvent.change(slider, {target: {value: String(GRID_START_MS - 10)}}))
    expect(page.getByRole('figure').elements()).toHaveLength(7)
    expect(pullRequests.element().querySelector('img')).toBe(image)

    act(() => fireEvent.change(slider, {target: {value: String(GRID_START_MS + 7 * GRID_DEAL_INTERVAL_MS)}}))
    expect(placeholderElement).not.toBeVisible()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_START_MS + 7 * GRID_DEAL_INTERVAL_MS + 10)}}))
    await expect.element(placeholder).toBeVisible()
    expect(pullRequests.element().querySelector('img')).toBe(image)

    act(() => fireEvent.change(slider, {target: {value: String(GRID_SWAPS_COMPLETE_MS)}}))
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(pullRequests.element().querySelector('img')).toBe(image)
    act(() => fireEvent.change(slider, {target: {value: '0'}}))
    expect(image?.isConnected).toBe(true)
    expect(page.getByRole('figure').elements()).toHaveLength(0)
  })

  it('keeps the center migration hidden until the screenshots have cleared the deck', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_SWAPS_COMPLETE_MS)}}))
    const center = page.getByRole('figure', {name: 'Milestones (screenshot placeholder)'}).element()
    const insights = page.getByRole('figure', {name: 'Insights', exact: true})
    const image = insights.element().querySelector('img')
    expect(center.querySelector('img')).toBeNull()
    expect(center).toBeVisible()
    expect(center).toHaveTextContent('Screenshot pending')
    expect(image).toBeVisible()

    act(() => fireEvent.change(slider, {target: {value: String(GRID_START_MS - 10)}}))
    expect(center).not.toBeVisible()
    expect(image).toBeVisible()
    expect(insights.element().querySelector('img')).toBe(image)
    act(() => fireEvent.change(slider, {target: {value: String(GRID_CENTER_START_MS)}}))
    expect(center).not.toBeVisible()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_CENTER_START_MS + 10)}}))
    expect(center).toBeVisible()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_COMPLETE_MS)}}))
    expect(center).toBeVisible()
    expect(image).toBeVisible()
    expect(image?.isConnected).toBe(true)
  })

  it('slides content within a persistent grid cell and restores the original when seeking backward', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_COMPLETE_MS)}}))
    const cell = page.getByRole('figure', {name: 'Actions', exact: true}).element()
    const image = cell.querySelector('img')
    expect(image).not.toBeNull()
    expect(image).toBeVisible()

    act(() => fireEvent.change(slider, {target: {value: String(GRID_SWAP_START_MS + GRID_SWAP_DURATION_MS / 2)}}))
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(page.getByRole('figure', {name: 'Branches (screenshot placeholder)'}).element()).toBe(cell)
    expect(cell.querySelector('img')).toBe(image)
    expect(image).toBeVisible()
    act(() => fireEvent.change(slider, {target: {value: String(GRID_SWAP_START_MS + GRID_SWAP_DURATION_MS)}}))
    expect(image).not.toBeVisible()

    act(() => fireEvent.change(slider, {target: {value: String(GRID_COMPLETE_MS)}}))
    expect(page.getByRole('figure', {name: 'Actions', exact: true}).element()).toBe(cell)
    expect(cell.querySelector('img')).toBe(image)
    expect(image).toBeVisible()
  })

  it('hides controls for a clean take and exits the countdown with Escape', async () => {
    render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Start clean take'})).toBeEnabled()
    await expect.element(page.getByRole('button', {name: 'Exit recording'})).not.toBeInTheDocument()
    await userEvent.click(page.getByRole('button', {name: 'Start clean take'}))
    await expect.element(page.getByRole('status', {name: 'Recording starts in 3'})).toBeVisible()
    await expect.element(page.getByRole('button', {name: 'Reset'})).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Play', exact: true})).toBeVisible()
    await expect.element(page.getByRole('slider')).toHaveValue('0')
    await expect.element(page.getByRole('region')).toHaveFocus()
  })

  it('targets a screenshot, clicks and covers the film, then restores the grid when seeking backward', async () => {
    const {container} = render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const cursor = container.querySelector<HTMLElement>(`.${classes.Cursor}`)
    const wipe = container.querySelector<HTMLElement>(`.${classes.Wipe}`)
    if (!cursor || !wipe) throw new Error('Missing transition layers')
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))

    seek(CURSOR_START_MS - 10)
    expect(cursor).not.toBeVisible()
    const cell = page.getByRole('figure', {name: 'Pull requests', exact: true}).element()
    const image = cell.querySelector('img')
    expect(image).not.toBeNull()
    seek(CURSOR_ARRIVAL_MS)
    expect(cursor).toBeVisible()
    expect(cursor).toHaveAttribute('aria-hidden', 'true')
    const target = cell.getBoundingClientRect()
    const pointer = cursor.getBoundingClientRect()
    expect(pointer.x).toBeCloseTo(target.x + target.width / 2, 0)
    expect(pointer.y).toBeCloseTo(target.y + target.height / 2, 0)
    seek(CURSOR_CLICK_MS)
    expect(cursor).toHaveAttribute('data-clicking', 'true')
    expect(getComputedStyle(cursor, '::before').opacity).toBe('1')
    seek(CURSOR_CLICK_MS + 100)
    const arrow = cursor.querySelector('svg')
    if (!arrow) throw new Error('Missing cursor arrow')
    expect(Number(getComputedStyle(arrow).scale)).toBeLessThan(1)

    seek(WIPE_START_MS + WIPE_DURATION_MS / 2)
    const film = page.getByRole('group', {name: 'Migration transition: Wiping to next slide'}).element()
    const bounds = film.getBoundingClientRect()
    const panel = wipe.getBoundingClientRect()
    expect(getComputedStyle(wipe).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(panel.left).toBeLessThan(bounds.left)
    expect(panel.right).toBeGreaterThan(bounds.left)
    expect(panel.right).toBeLessThan(bounds.right)
    expect(panel.height).toBeCloseTo(bounds.height)
    seek(WIPE_COMPLETE_MS)
    expect(wipe.getBoundingClientRect().toJSON()).toEqual(bounds.toJSON())
    expect(cell).not.toBeVisible()
    expect(cursor).not.toBeVisible()
    expect(cell.querySelector('img')).toBe(image)
    expect(image?.isConnected).toBe(true)
    expect(page.getByRole('figure').elements()).toHaveLength(0)

    seek(CURSOR_CLICK_MS)
    expect(cursor).toBeVisible()
    expect(cursor).toHaveAttribute('data-clicking', 'true')
    expect(cell).toBeVisible()
    expect(cell.querySelector('img')).toBe(image)
    seek(0)
    expect(cursor).not.toBeVisible()
    expect(getComputedStyle(wipe).translate).toBe('-100%')
  })

  it.each([WIPE_START_MS, HERO_START_MS])(
    'pauses and resumes the wipe at %i, and stops on the closing message',
    async start => {
      const {container} = render(<PageLayoutShowcase clickTransition />)
      await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
      const slider = page.getByRole('slider').element()
      const wipe = container.querySelector<HTMLElement>(`.${classes.Wipe}`)
      if (!wipe) throw new Error('Missing white wipe')
      act(() => fireEvent.change(slider, {target: {value: String(start)}}))
      let frame: FrameRequestCallback | undefined
      vi.spyOn(performance, 'now').mockReturnValue(0)
      const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
        frame = callback
        return 42
      })
      const cancel = vi.spyOn(window, 'cancelAnimationFrame')
      act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
      act(() => frame?.(200))
      expect(slider).toHaveValue(String(start + 200))
      const pausedPanel = wipe.getBoundingClientRect().toJSON()
      act(() => fireEvent.click(page.getByRole('button', {name: 'Pause', exact: true}).element()))
      expect(cancel).toHaveBeenCalledWith(42)
      expect(wipe.getBoundingClientRect().toJSON()).toEqual(pausedPanel)
      act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
      expect(wipe.getBoundingClientRect().toJSON()).toEqual(pausedPanel)
      request.mockClear()
      act(() => frame?.(MIGRATION_DURATION_MS))
      expect(slider).toHaveValue(String(MIGRATION_DURATION_MS))
      expect(page.getByRole('button', {name: 'Replay'}).element()).toBeEnabled()
      expect(page.getByRole('group', {name: 'Migration closing: Still Primer.'}).element()).toBeVisible()
      expect(getComputedStyle(wipe).translate).toBe('100%')
      expect(page.getByRole('heading', {name: 'Still Primer.'}).element()).toBeVisible()
      expect(page.getByRole('figure').elements()).toHaveLength(0)
      expect(request).not.toHaveBeenCalled()
    },
  )

  it('keeps the logo hidden while preserving both non-mirrored faces across seeking and the final reveal', async () => {
    render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))
    seek(LOGO_START_MS + LOGO_TRAVEL_MS / 2)
    const logo = page.getByLabelText('Primer logo', {exact: true}).element()
    const spin = logo.querySelector(`.${classes.LogoSpin}`)
    if (!spin) throw new Error('Missing 3D logo card')
    const faces = Array.from(logo.querySelectorAll('img'))
    expect(faces).toHaveLength(2)
    expect(faces[0].src).toBe(faces[1].src)
    expect(faces[0].src).toBe(primerLogoSrc)
    expect(faces[0].naturalWidth).toBe(200)
    expect(getComputedStyle(logo).perspective).not.toBe('none')
    expect(getComputedStyle(spin).transformStyle).toBe('preserve-3d')
    for (const face of faces) {
      expect(getComputedStyle(face).backfaceVisibility).toBe('hidden')
      expect(face).not.toBeVisible()
    }
    expect(new DOMMatrixReadOnly(getComputedStyle(faces[1]).transform).m11).toBe(-1)
    expect(logo).toBeInTheDocument()
    expect(logo).not.toBeVisible()
    expect(spin).not.toBeVisible()
    expect(page.getByRole('img', {name: 'Primer logo', exact: true}).elements()).toHaveLength(0)

    seek(LOGO_START_MS + LOGO_TURN_MS / 2)
    const backFacing = new DOMMatrixReadOnly(getComputedStyle(spin).transform)
    const backFace = new DOMMatrixReadOnly(getComputedStyle(faces[1]).transform)
    const combined = backFacing.multiply(backFace)
    expect(combined.m11).toBeCloseTo(1)
    expect(combined.m33).toBeCloseTo(1)
    seek(LOGO_START_MS + (LOGO_TURN_MS * 3) / 4)
    expect(new DOMMatrixReadOnly(getComputedStyle(spin).transform).m11).toBeCloseTo(0)
    seek(LOGO_START_MS - 10)
    expect(logo).not.toBeVisible()
    seek(LOGO_COMPLETE_MS)
    expect(logo).not.toBeVisible()
    seek(LOGO_START_MS + LOGO_TRAVEL_MS / 2)
    expect(page.getByLabelText('Primer logo', {exact: true}).element()).toBe(logo)
    expect(Array.from(logo.querySelectorAll('img'))).toEqual(faces)
  })

  it('reveals the same screenshot at 75% width without exposing the grid or remounting assets', async () => {
    const {container} = render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))
    seek(HERO_COMPLETE_MS)
    const cell = page.getByRole('figure', {name: 'Pull requests', exact: true}).element()
    const image = cell.querySelector('img')
    const caption = cell.querySelector('figcaption')
    const wipe = container.querySelector(`.${classes.Wipe}`)
    if (!image || !caption || !wipe) throw new Error('Missing screenshot or wipe')
    const film = page.getByRole('group', {name: 'Migration spotlight: Pull requests'}).element().getBoundingClientRect()
    const hero = cell.getBoundingClientRect()
    expect(hero.width / film.width).toBeCloseTo(0.75)
    expect(hero.height / film.height).toBeGreaterThan(0.7)
    expect(hero.height / film.height).toBeLessThan(0.8)
    expect(hero.left + hero.width / 2).toBeCloseTo(film.left + film.width / 2, 0)
    expect(hero.top + hero.height / 2).toBeCloseTo(film.top + film.height / 2, 0)
    expect(caption).not.toBeVisible()
    expect(page.getByRole('figure').elements()).toHaveLength(1)
    expect(image.getBoundingClientRect().width).toBeCloseTo(hero.width)

    seek(GRID_SWAPS_COMPLETE_MS)
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(cell.querySelector('img')).toBe(image)
    expect(caption).toBeVisible()
    seek(HERO_START_MS - 10)
    expect(cell).not.toBeVisible()
    seek(HERO_START_MS)
    expect(cell).not.toBeVisible()
    expect(cell.getBoundingClientRect().toJSON()).toEqual(hero.toJSON())
    seek(HERO_START_MS + HERO_REVEAL_DURATION_MS / 2)
    expect(page.getByRole('figure').elements()).toHaveLength(1)
    expect(cell).toBeVisible()
    expect(wipe.getBoundingClientRect().left).toBeGreaterThan(film.left)
    expect(wipe.getBoundingClientRect().left).toBeLessThan(film.right)
    expect(cell.getBoundingClientRect().toJSON()).toEqual(hero.toJSON())
    seek(HERO_COMPLETE_MS)
    expect(wipe.getBoundingClientRect().left).toBeCloseTo(film.right)
    expect(page.getByRole('figure', {name: 'Pull requests', exact: true}).element()).toBe(cell)
    expect(cell.querySelector('img')).toBe(image)
    expect(container.querySelectorAll('img')).toHaveLength(9)
    seek(GRID_SWAPS_COMPLETE_MS)
    expect(page.getByRole('figure').elements()).toHaveLength(9)
    expect(cell.querySelector('img')).toBe(image)
  })

  it('preserves pause and resume for the hidden logo travel and rotation on the same clock', async () => {
    render(<PageLayoutShowcase clickTransition />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(LOGO_START_MS + LOGO_TRAVEL_MS / 2)}}))
    const logo = page.getByLabelText('Primer logo', {exact: true}).element()
    const spin = logo.querySelector(`.${classes.LogoSpin}`)
    if (!spin) throw new Error('Missing 3D logo card')
    let frame: FrameRequestCallback | undefined
    vi.spyOn(performance, 'now').mockReturnValue(0)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frame = callback
      return 42
    })
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    act(() => frame?.(200))
    const position = logo.getBoundingClientRect().toJSON()
    const rotation = getComputedStyle(spin).transform
    act(() => fireEvent.click(page.getByRole('button', {name: 'Pause', exact: true}).element()))
    expect(cancel).toHaveBeenCalledWith(42)
    expect(logo.getBoundingClientRect().toJSON()).toEqual(position)
    expect(getComputedStyle(spin).transform).toBe(rotation)
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    expect(logo.getBoundingClientRect().toJSON()).toEqual(position)
    expect(getComputedStyle(spin).transform).toBe(rotation)
    act(() => frame?.(200))
    expect(logo.getBoundingClientRect().left).toBeLessThan(position.left)
    expect(getComputedStyle(spin).transform).not.toBe(rotation)
    act(() => frame?.(MIGRATION_DURATION_MS))
    expect(logo).not.toBeVisible()
    expect(slider).toHaveValue(String(MIGRATION_DURATION_MS))
  })

  it('centers each closing phrase and preserves all images when seeking back to the hero', async () => {
    const {container} = render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    const seek = (time: number) => act(() => fireEvent.change(slider, {target: {value: String(time)}}))
    const images = Array.from(container.querySelectorAll('img'))
    const film = container.querySelector(`.${classes.Film}`)
    if (!film) throw new Error('Missing film')
    const bounds = film.getBoundingClientRect()
    for (const [index, word] of closingWords.entries()) {
      seek(CLOSING_START_MS + index * CLOSING_WORD_INTERVAL_MS + CLOSING_TRANSITION_MS)
      const heading = page.getByRole('heading', {name: `Still ${word}`}).element()
      const text = heading.getBoundingClientRect()
      expect(text.left + text.width / 2).toBeCloseTo(bounds.left + bounds.width / 2, 0)
      expect(text.top + text.height / 2).toBeCloseTo(bounds.top + bounds.height / 2, 0)
      const words = heading.querySelector(`.${classes.ClosingWords}`)
      const active = words?.querySelector('[data-visible="true"]')
      if (!words || !active) throw new Error('Missing active closing word')
      expect(words.getBoundingClientRect().width).toBeCloseTo(active.getBoundingClientRect().width, 0)
      expect(active).toHaveTextContent(word)
      expect(getComputedStyle(active).opacity).toBe('1')
      expect(active.getBoundingClientRect().top).toBeCloseTo(words.getBoundingClientRect().top, 0)
      expect(page.getByRole('figure').elements()).toHaveLength(0)
    }
    seek(HERO_COMPLETE_MS)
    expect(page.getByRole('figure', {name: 'Pull requests', exact: true}).element()).toBeVisible()
    expect(page.getByRole('heading', {name: 'Still Primer.'}).elements()).toHaveLength(0)
    expect(Array.from(container.querySelectorAll('img'))).toEqual(images)
  })

  it('pauses and resumes the closing word roll and width on the shared clock', async () => {
    const {container} = render(<PageLayoutShowcase />)
    await expect.element(page.getByRole('button', {name: 'Replay'})).toBeEnabled()
    const slider = page.getByRole('slider').element()
    act(() => fireEvent.change(slider, {target: {value: String(CLOSING_START_MS + CLOSING_WORD_INTERVAL_MS)}}))
    const words = container.querySelector(`.${classes.ClosingWords}`)
    const incoming = words?.querySelectorAll('span')[1]
    if (!words || !incoming) throw new Error('Missing animated word')
    let frame: FrameRequestCallback | undefined
    vi.spyOn(performance, 'now').mockReturnValue(0)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frame = callback
      return 42
    })
    const initial = getComputedStyle(incoming).translate
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    act(() => frame?.(CLOSING_TRANSITION_MS / 2))
    const translation = getComputedStyle(incoming).translate
    const width = words.getBoundingClientRect().width
    expect(translation).not.toBe(initial)
    act(() => fireEvent.click(page.getByRole('button', {name: 'Pause', exact: true}).element()))
    expect(getComputedStyle(incoming).translate).toBe(translation)
    expect(words.getBoundingClientRect().width).toBe(width)
    act(() => fireEvent.click(page.getByRole('button', {name: 'Play', exact: true}).element()))
    expect(getComputedStyle(incoming).translate).toBe(translation)
    act(() => frame?.(CLOSING_TRANSITION_MS))
    expect(incoming.getBoundingClientRect().top).toBeCloseTo(words.getBoundingClientRect().top, 0)
    expect(getComputedStyle(incoming).opacity).toBe('1')
  })

  it('keeps the clock monotonic when the first frame predates the effect and cancels on unmount', async () => {
    const {unmount} = render(<PageLayoutShowcase />)
    const start = page.getByRole('button', {name: 'Start clean take'})
    await expect.element(start).toBeEnabled()
    const slider = page.getByRole('slider').element()
    let frame: FrameRequestCallback | undefined
    vi.spyOn(performance, 'now').mockReturnValue(100)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frame = callback
      return 42
    })
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')

    // Drive exact frame timestamps rather than browser actionability frames.
    act(() => fireEvent.click(start.element()))
    expect(frame).toBeDefined()
    act(() => frame?.(90))
    expect(page.getByRole('status', {name: 'Recording starts in 3'}).element()).toHaveTextContent('3')
    act(() => frame?.(3_100))
    expect(slider).toHaveValue('0')
    unmount()
    expect(cancel).toHaveBeenCalledWith(42)
  })
})
