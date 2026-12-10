import {act, fireEvent, render, renderHook} from '@testing-library/react'
import type React from 'react'
import {useRef, useState} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {LiveRegionElement} from '@primer/live-region-element'
import {useAnnounce} from '../useAnnounce'
import {announce as announceLiveRegion, announceFromElement, clearLiveRegion} from '../../liveRegion'
import {getLiveRegion} from '../../../live-region/__tests__/test-helpers'
import {createRenderCounter} from '../../../utils/testing/profiler'

describe('useAnnounce', () => {
  beforeEach(() => {
    document.body.appendChild(document.createElement('live-region'))
  })

  afterEach(() => {
    getLiveRegion().clear()
    getLiveRegion().remove()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('announces explicit messages politely with delayMs and cancels superseded messages', async () => {
    vi.useFakeTimers()
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref, {delayMs: 150})
      return (
        <div ref={ref}>
          <button type="button" onClick={() => announce('1 row selected')}>
            Select 1
          </button>
          <button type="button" onClick={() => announce('2 rows selected')}>
            Select 2
          </button>
        </div>
      )
    }

    render(<Demo />)

    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 1'}).element())
    })
    await act(async () => vi.advanceTimersByTime(100))
    expect(liveRegion.getMessage('polite')).toBe('')

    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 2'}).element())
    })
    await act(async () => vi.advanceTimersByTime(149))
    expect(liveRegion.getMessage('polite')).toBe('')

    await act(async () => vi.advanceTimersByTime(1))
    expect(liveRegion.getMessage('polite')).toBe('2 rows selected')
    expect(announceSpy).toHaveBeenCalledTimes(2)
    expect(announceSpy).toHaveBeenLastCalledWith('2 rows selected', {politeness: 'polite', delayMs: 150})
  })

  it('supports assertive announcements', async () => {
    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref, {politeness: 'assertive'})
      return (
        <div ref={ref}>
          <button type="button" onClick={() => announce('Action failed')}>
            Trigger
          </button>
        </div>
      )
    }

    render(<Demo />)
    await userEvent.click(page.getByRole('button', {name: 'Trigger'}))

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('assertive')).toBe('Action failed')
    expect(liveRegion.getMessage('polite')).toBe('')
  })

  it('deduplicates repeated messages and ignores empty or whitespace-only text', async () => {
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      return (
        <div ref={ref}>
          <button type="button" onClick={() => announce('   ')}>
            Blank
          </button>
          <button type="button" onClick={() => announce('  Saved  ')}>
            Save
          </button>
        </div>
      )
    }

    render(<Demo />)
    await userEvent.click(page.getByRole('button', {name: 'Blank'}))
    expect(announceSpy).not.toHaveBeenCalled()

    const saveButton = page.getByRole('button', {name: 'Save'})
    await userEvent.click(saveButton)
    await userEvent.click(saveButton)
    expect(liveRegion.getMessage('polite')).toBe('Saved')
    expect(announceSpy).toHaveBeenCalledTimes(1)
  })

  it('does not read rendered text for an empty element', () => {
    const ref = {current: document.createElement('div')}
    const {result} = renderHook(() => useAnnounce(ref))
    const innerTextSpy = vi.spyOn(HTMLElement.prototype, 'innerText', 'get')

    act(() => result.current.announce())

    expect(innerTextSpy).not.toHaveBeenCalled()
  })

  it('skips announcements when hidden by prop, display: none, or visibility: hidden', async () => {
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo({hidden, style}: {hidden?: boolean; style?: React.CSSProperties}) {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref, {hidden})
      return (
        <>
          <div ref={ref} style={style}>
            Target
          </div>
          <button type="button" onClick={() => announce('Should not announce')}>
            Announce
          </button>
        </>
      )
    }

    const {rerender} = render(<Demo hidden />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))
    expect(announceSpy).not.toHaveBeenCalled()

    rerender(<Demo style={{display: 'none'}} />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))
    expect(announceSpy).not.toHaveBeenCalled()

    rerender(<Demo style={{visibility: 'hidden'}} />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))
    expect(announceSpy).not.toHaveBeenCalled()

    // Becoming visible later allows the previously skipped message to announce.
    rerender(<Demo />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))
    expect(liveRegion.getMessage('polite')).toBe('Should not announce')
    expect(announceSpy).toHaveBeenCalledTimes(1)
  })

  it('cancels pending announcements and resets deduplication when updates occur while hidden', async () => {
    vi.useFakeTimers()
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo({hidden, style}: {hidden?: boolean; style?: React.CSSProperties}) {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref, {delayMs: 150, hidden})
      return (
        <>
          <div ref={ref} style={style}>
            Target
          </div>
          <button type="button" onClick={() => announce('1 row selected')}>
            Select 1
          </button>
          <button type="button" onClick={() => announce('2 rows selected')}>
            Select 2
          </button>
          <button type="button" onClick={() => announce('Selection cleared')}>
            Clear
          </button>
        </>
      )
    }

    const {rerender} = render(<Demo />)

    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 1', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(150))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected')
    expect(announceSpy).toHaveBeenCalledTimes(1)

    // Queue a delayed update, then clear while CSS-hidden before the delay elapses.
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 2', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(100))
    rerender(<Demo style={{display: 'none'}} />)
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Clear', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(200))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected')
    expect(announceSpy).toHaveBeenCalledTimes(2)

    // Once visible again, repeating the earlier message re-announces (LiveRegionElement appends NBSP).
    rerender(<Demo />)
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 1', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(150))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected\u00a0')
    expect(announceSpy).toHaveBeenCalledTimes(3)

    // Updates while hidden={true} also cancel an in-flight delayed announcement and reset deduplication.
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 2', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(100))
    rerender(<Demo hidden />)
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Clear', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(200))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected\u00a0')
    expect(announceSpy).toHaveBeenCalledTimes(4)

    rerender(<Demo />)
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select 1', exact: true}).element())
    })
    await act(async () => vi.advanceTimersByTime(150))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected')
    expect(announceSpy).toHaveBeenCalledTimes(5)
  })

  it('cancels pending announcements on explicit cancel() and allows re-announcing', async () => {
    vi.useFakeTimers()
    const liveRegion = getLiveRegion()

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce, cancel} = useAnnounce(ref, {delayMs: 150})
      return (
        <div ref={ref}>
          <button type="button" onClick={() => announce('1 row selected')}>
            Select
          </button>
          <button type="button" onClick={() => cancel()}>
            Cancel
          </button>
        </div>
      )
    }

    render(<Demo />)

    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select'}).element())
    })
    await act(async () => vi.advanceTimersByTime(100))
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Cancel'}).element())
    })
    await act(async () => vi.advanceTimersByTime(200))
    expect(liveRegion.getMessage('polite')).toBe('')

    // After cancel(), the same message can be announced again.
    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select'}).element())
    })
    await act(async () => vi.advanceTimersByTime(150))
    expect(liveRegion.getMessage('polite')).toBe('1 row selected')
  })

  it('cancels pending announcement on unmount before delivery', async () => {
    vi.useFakeTimers()
    const liveRegion = getLiveRegion()

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref, {delayMs: 150})
      return (
        <div ref={ref}>
          <button type="button" onClick={() => announce('Pending message')}>
            Select
          </button>
        </div>
      )
    }

    const {unmount} = render(<Demo />)

    await act(async () => {
      fireEvent.click(page.getByRole('button', {name: 'Select'}).element())
    })
    await act(async () => vi.advanceTimersByTime(149))
    unmount()
    await act(async () => vi.advanceTimersByTime(200))
    expect(liveRegion.getMessage('polite')).toBe('')
  })

  it('reads element aria-label or textContent when message is omitted and causes zero extra renders', async () => {
    const [Wrap, counter] = createRenderCounter()
    const liveRegion = getLiveRegion()

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      const [label, setLabel] = useState('First label')
      return (
        <Wrap>
          <div ref={ref} role="status" aria-label={label}>
            Ignored child text
          </div>
          <button type="button" onClick={() => announce()}>
            Read
          </button>
          <button type="button" onClick={() => setLabel('Second label')}>
            Rename
          </button>
        </Wrap>
      )
    }

    render(<Demo />)
    counter.reset()

    await userEvent.click(page.getByRole('button', {name: 'Read'}))
    expect(liveRegion.getMessage('polite')).toBe('First label')
    expect(counter.updateCount).toBe(0)

    await userEvent.click(page.getByRole('button', {name: 'Rename'}))
    await userEvent.click(page.getByRole('button', {name: 'Read'}))
    await expect.poll(() => liveRegion.getMessage('polite')).toBe('Second label')
    expect(counter.updateCount).toBe(1)
  })

  it('announces element text when the existing live region does not support announceFromElement', async () => {
    const liveRegion = getLiveRegion()
    Object.defineProperty(liveRegion, 'announceFromElement', {configurable: true, value: undefined})

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      return (
        <>
          <div ref={ref}>
            Saved<span style={{display: 'none'}}> hidden</span>
          </div>
          <button type="button" onClick={() => announce()}>
            Announce
          </button>
        </>
      )
    }

    render(<Demo />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))

    expect(liveRegion.getMessage('polite')).toBe('Saved')
  })

  it('skips rendered-text extraction for repeated source text', () => {
    const target = document.createElement('div')
    target.textContent = 'Saved'
    document.body.appendChild(target)
    const {result} = renderHook(() => useAnnounce({current: target}))
    const innerTextSpy = vi.spyOn(target, 'innerText', 'get')

    try {
      act(() => result.current.announce())
      const firstAnnouncementReadCount = innerTextSpy.mock.calls.length
      expect(firstAnnouncementReadCount).toBeGreaterThan(0)
      act(() => result.current.announce())

      expect(innerTextSpy).toHaveBeenCalledTimes(firstAnnouncementReadCount)
    } finally {
      target.remove()
    }
  })

  it('does not throw when the existing live region has not been upgraded', async () => {
    const liveRegion = getLiveRegion()
    const originalAnnounce = liveRegion.announce
    const originalAnnounceFromElement = liveRegion.announceFromElement
    Object.defineProperties(liveRegion, {
      announce: {configurable: true, value: undefined},
      announceFromElement: {configurable: true, value: undefined},
    })

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      return (
        <>
          <div ref={ref}>Saved</div>
          <button type="button" onClick={() => announce()}>
            Announce
          </button>
        </>
      )
    }

    try {
      render(<Demo />)
      await userEvent.click(page.getByRole('button', {name: 'Announce'}))
      expect(liveRegion.getMessage('polite')).toBe('')

      Object.defineProperties(liveRegion, {
        announce: {configurable: true, value: originalAnnounce},
        announceFromElement: {configurable: true, value: originalAnnounceFromElement},
      })
      await userEvent.click(page.getByRole('button', {name: 'Announce'}))
      expect(liveRegion.getMessage('polite')).toBe('Saved')
    } finally {
      Object.defineProperties(liveRegion, {
        announce: {configurable: true, value: originalAnnounce},
        announceFromElement: {configurable: true, value: originalAnnounceFromElement},
      })
    }
  })

  it.each(['function', 'undefined'] as const)('handles a legacy announcement returning %s', legacyHandle => {
    const liveRegion = getLiveRegion()
    const originalAnnounce = liveRegion.announce
    const target = document.createElement('div')
    target.textContent = 'Saved'
    document.body.appendChild(target)
    const cancel = vi.fn()
    Object.defineProperty(liveRegion, 'announce', {
      configurable: true,
      value: () => (legacyHandle === 'function' ? cancel : undefined),
    })

    const {result, unmount} = renderHook(() => useAnnounce({current: target}))

    try {
      act(() => result.current.announce('Saved'))
      expect(() => unmount()).not.toThrow()
      if (legacyHandle === 'function') {
        expect(cancel).toHaveBeenCalledOnce()
      }
    } finally {
      Object.defineProperty(liveRegion, 'announce', {configurable: true, value: originalAnnounce})
      target.remove()
    }
  })

  it('does not call announce on a newly created legacy live region that lacks the method', async () => {
    const liveRegion = getLiveRegion()
    const originalAnnounce = LiveRegionElement.prototype.announce
    liveRegion.remove()
    Object.defineProperty(LiveRegionElement.prototype, 'announce', {configurable: true, value: undefined})

    try {
      expect(await announceLiveRegion('Saved')).toBeNull()
      expect(document.querySelector('live-region')).toBeNull()
    } finally {
      Object.defineProperty(LiveRegionElement.prototype, 'announce', {configurable: true, value: originalAnnounce})
      document.body.appendChild(liveRegion)
    }
  })

  it('falls back to announce for a newly created legacy live region without announceFromElement', async () => {
    const liveRegion = getLiveRegion()
    const originalAnnounceFromElement = LiveRegionElement.prototype.announceFromElement
    const target = document.createElement('div')
    target.textContent = 'Saved'
    document.body.appendChild(target)
    liveRegion.remove()
    Object.defineProperty(LiveRegionElement.prototype, 'announceFromElement', {configurable: true, value: undefined})

    try {
      await announceFromElement(target)
      expect(getLiveRegion().getMessage('polite')).toBe('Saved')
    } finally {
      Object.defineProperty(LiveRegionElement.prototype, 'announceFromElement', {
        configurable: true,
        value: originalAnnounceFromElement,
      })
      target.remove()
    }
  })

  it('does not announce empty text through the element fallback', () => {
    const liveRegion = getLiveRegion()
    const announce = liveRegion.announce
    Object.defineProperty(liveRegion, 'announceFromElement', {configurable: true, value: undefined})
    const announceSpy = vi.spyOn(liveRegion, 'announce')
    const target = document.createElement('div')
    target.textContent = ' \n '

    try {
      expect(announceFromElement(target)).toBeNull()
      expect(announceSpy).not.toHaveBeenCalled()
    } finally {
      Object.defineProperty(liveRegion, 'announce', {configurable: true, value: announce})
    }
  })

  it('uses the supplied live region and rendered text in the element fallback', async () => {
    const liveRegion = getLiveRegion()
    const originalAnnounceFromElement = liveRegion.announceFromElement
    Object.defineProperty(liveRegion, 'announceFromElement', {configurable: true, value: undefined})
    const target = document.createElement('div')
    target.append('Saved')
    const hiddenText = document.createElement('span')
    hiddenText.textContent = ' hidden'
    hiddenText.style.display = 'none'
    target.appendChild(hiddenText)
    document.body.appendChild(target)

    try {
      const announcement = announceFromElement(target, {from: liveRegion})
      expect(announcement).not.toBeNull()
      await announcement
      expect(liveRegion.getMessage('polite')).toBe('Saved')
    } finally {
      Object.defineProperty(liveRegion, 'announceFromElement', {
        configurable: true,
        value: originalAnnounceFromElement,
      })
      target.remove()
    }
  })

  it('selects live regions within open dialogs and outside closed dialogs', async () => {
    const bodyRegion = getLiveRegion()
    const openDialog = document.createElement('dialog')
    openDialog.open = true
    const openRegion = document.createElement('live-region') as LiveRegionElement
    const openTarget = document.createElement('div')
    openDialog.append(openRegion, openTarget)
    document.body.appendChild(openDialog)

    const closedDialog = document.createElement('dialog')
    const closedRegion = document.createElement('live-region') as LiveRegionElement
    const closedTarget = document.createElement('div')
    closedDialog.append(closedRegion, closedTarget)
    document.body.appendChild(closedDialog)

    try {
      await announceLiveRegion('Open dialog', {from: openTarget})
      await announceLiveRegion('Closed dialog', {from: closedTarget})

      expect(openRegion.getMessage('polite')).toBe('Open dialog')
      expect(bodyRegion.getMessage('polite')).toBe('Closed dialog')
      expect(closedRegion.getMessage('polite')).toBe('')
    } finally {
      openDialog.remove()
      closedDialog.remove()
    }
  })

  it('does not throw when clearing an existing live region without a clear method', () => {
    const liveRegion = getLiveRegion()
    const clear = liveRegion.clear
    Object.defineProperty(liveRegion, 'clear', {configurable: true, value: undefined})

    try {
      expect(() => clearLiveRegion(liveRegion)).not.toThrow()
    } finally {
      Object.defineProperty(liveRegion, 'clear', {configurable: true, value: clear})
    }
  })
})
