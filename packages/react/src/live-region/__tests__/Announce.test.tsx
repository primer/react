import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest'
import React, {StrictMode} from 'react'
import {render, act, waitFor} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {Announce} from '../Announce'
import {AriaAlert} from '../AriaAlert'
import {AriaStatus} from '../AriaStatus'
import {getLiveRegion} from './test-helpers'
import type {LiveRegionElement} from '@primer/live-region-element'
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

  it.each([
    {name: 'AriaAlert', Component: AriaAlert, politeness: 'assertive', hasPageRegion: true},
    {name: 'AriaAlert', Component: AriaAlert, politeness: 'assertive', hasPageRegion: false},
    {name: 'AriaStatus', Component: AriaStatus, politeness: 'polite', hasPageRegion: true},
    {name: 'AriaStatus', Component: AriaStatus, politeness: 'polite', hasPageRegion: false},
  ] as const)(
    '$name announces changes inside a modal dialog (page region: $hasPageRegion)',
    async ({Component, politeness, hasPageRegion}) => {
      const pageRegion = getLiveRegion()
      if (!hasPageRegion) {
        pageRegion.remove()
      }
      const dialog = document.createElement('dialog')
      document.body.appendChild(dialog)
      dialog.showModal()

      function Demo() {
        const [message, setMessage] = React.useState('')
        return (
          <>
            <button type="button" onClick={() => setMessage('Updated message')}>
              Update
            </button>
            <Component>{message}</Component>
          </>
        )
      }

      try {
        render(<Demo />, {container: dialog})
        await userEvent.click(page.getByRole('button', {name: 'Update'}))
        await expect
          .poll(() => dialog.querySelector<LiveRegionElement>('live-region')?.getMessage(politeness))
          .toBe('Updated message')
        expect(pageRegion.getMessage(politeness)).toBe('')
        expect(document.body.querySelectorAll('live-region')).toHaveLength(hasPageRegion ? 2 : 1)
      } finally {
        dialog.remove()
        if (!hasPageRegion) {
          document.body.appendChild(pageRegion)
        }
      }
    },
  )

  it('uses an existing live region in a modal dialog before one on the page', async () => {
    const pageRegion = getLiveRegion()
    const dialog = document.createElement('dialog')
    document.body.appendChild(dialog)
    dialog.showModal()

    try {
      const {rerender} = render(<AriaAlert />, {container: dialog})
      const dialogRegion = document.createElement('live-region') as LiveRegionElement
      dialog.appendChild(dialogRegion)
      rerender(<AriaAlert>Action failed</AriaAlert>)
      await expect.poll(() => dialogRegion.getMessage('assertive')).toBe('Action failed')
      expect(pageRegion.getMessage('assertive')).toBe('')
      expect(dialog.querySelectorAll('live-region')).toHaveLength(1)
    } finally {
      dialog.remove()
    }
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
