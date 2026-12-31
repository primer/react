import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest'
import React, {StrictMode} from 'react'
import {render, act, waitFor} from '@testing-library/react'
import {page} from 'vitest/browser'
import {Announce} from '../Announce'
import {getLiveRegion} from './test-helpers'
import {implementsClassName} from '../../utils/testing'
import {createRenderCounter} from '../../utils/testing/profiler'

describe('Announce', () => {
  implementsClassName(Announce)
  beforeEach(() => {
    const liveRegion = document.createElement('live-region')
    document.body.appendChild(liveRegion)
  })

  afterEach(() => {
    // Reset the live-region after each test so that we do not have overlapping
    // messages from previous tests
    const liveRegion = getLiveRegion()
    document.body.removeChild(liveRegion)
    vi.useRealTimers()
  })

  it('should have a default politeness of `polite`', () => {
    render(<Announce>test</Announce>)

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('polite')).toBe('test')
  })

  it('should support an `assertive` politeness', () => {
    render(<Announce politeness="assertive">test</Announce>)

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('assertive')).toBe('test')
    expect(liveRegion.getMessage('polite')).toBe('')
  })

  it('announces delayed content when rendered in StrictMode', async () => {
    render(
      <StrictMode>
        <Announce delayMs={50}>test</Announce>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(getLiveRegion().getMessage('polite')).toBe('test')
    })
  })

  it('does not announce when announceOnShow changes after mount', () => {
    const {rerender} = render(<Announce announceOnShow={false}>test</Announce>)

    rerender(<Announce announceOnShow>test</Announce>)

    expect(getLiveRegion().getMessage('polite')).toBe('')
  })

  it('cancels delayed content after unmounting', async () => {
    const {unmount} = render(<Announce delayMs={50}>test</Announce>)

    unmount()
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 75))
    })

    expect(getLiveRegion().getMessage('polite')).toBe('')
  })

  it.each([
    {change: 'cleared', hidden: false, text: ''},
    {change: 'whitespace only', hidden: false, text: '  '},
    {change: 'hidden', hidden: true, text: 'Loading'},
  ])('cancels delayed content when $change', async ({hidden, text}) => {
    vi.useFakeTimers()
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')
    const {rerender} = render(<Announce delayMs={150}>Loading</Announce>)
    expect(announceSpy).toHaveBeenCalledTimes(1)

    await act(async () => vi.advanceTimersByTime(50))
    rerender(
      <Announce delayMs={150} hidden={hidden}>
        {text}
      </Announce>,
    )
    await act(async () => {})
    await act(async () => vi.advanceTimersByTime(150))

    expect(liveRegion.getMessage('polite')).toBe('')
  })

  it.each(['polite', 'assertive'] as const)('announces the same %s message again after a clear', async politeness => {
    const announceSpy = vi.spyOn(getLiveRegion(), 'announce')
    const {rerender} = render(<Announce politeness={politeness}>Saved</Announce>)

    rerender(<Announce politeness={politeness}>{''}</Announce>)
    await act(async () => {})
    expect(announceSpy).toHaveBeenCalledTimes(1)

    rerender(<Announce politeness={politeness}>Saved</Announce>)
    await act(async () => {})
    expect(announceSpy).toHaveBeenCalledTimes(2)
  })

  it('should pass additional props to the container element', () => {
    const {container} = render(<Announce data-testid="container">test</Announce>)

    expect(container.firstChild).toHaveAttribute('data-testid', 'container')
  })

  it('should support customizing the container element with `as`', () => {
    render(
      <Announce as="span" data-testid="container">
        test
      </Announce>,
    )
    expect(page.getByTestId('container').element().tagName).toBe('SPAN')
  })

  it('should not announce the contents of the container if `hidden={false}`', () => {
    render(<Announce hidden>test</Announce>)

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('polite')).not.toBe('test')
  })

  it('should not announce the contents of the container if `display: none`', () => {
    render(
      <Announce
        style={{
          display: 'none',
        }}
      >
        test
      </Announce>,
    )

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('polite')).not.toBe('test')
  })

  it('should not announce the contents of the container if `visibility: hidden`', () => {
    render(
      <Announce
        style={{
          visibility: 'hidden',
        }}
      >
        test
      </Announce>,
    )

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('polite')).not.toBe('test')
  })

  it('does not commit an extra render when its content changes', async () => {
    // Regression guard: the previous announcement text is tracked in a ref, so
    // the MutationObserver-driven announcement must not trigger an additional
    // React commit on every content change (which would cascade one render per
    // keystroke when tied to an input). Each content change should produce
    // exactly one render — the prop update — and no follow-up commit.
    const [Wrap, counter] = createRenderCounter()
    const {rerender} = render(
      <Wrap>
        <Announce>message 0</Announce>
      </Wrap>,
    )
    // Flush the initial mount announcement before measuring.
    await act(async () => {})
    counter.reset()

    const changes = 5
    for (let i = 1; i <= changes; i += 1) {
      rerender(
        <Wrap>
          <Announce>message {i}</Announce>
        </Wrap>,
      )
      // Flush the MutationObserver callback so a regressed setState would commit.
      await act(async () => {})
    }

    // The announcement path actually ran (so the render-count assertion is not
    // vacuous): wait for the live region's throttle queue to drain and surface
    // the latest content...
    await waitFor(() => {
      expect(getLiveRegion().getMessage('polite')).toBe('message 5')
    })
    // ...and it did so without any extra commit beyond the prop updates.
    expect(counter.updateCount).toBe(changes)
  })

  it('deduplicates unchanged content after StrictMode mount cleanup', async () => {
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    const {rerender} = render(
      <React.StrictMode>
        <Announce>test</Announce>
      </React.StrictMode>,
    )

    expect(liveRegion.getMessage('polite')).toBe('test')
    expect(announceSpy).toHaveBeenCalledTimes(2)

    rerender(
      <React.StrictMode>
        <Announce>
          test
          <span />
        </Announce>
      </React.StrictMode>,
    )
    await act(async () => {})

    expect(announceSpy).toHaveBeenCalledTimes(2)
  })
})
