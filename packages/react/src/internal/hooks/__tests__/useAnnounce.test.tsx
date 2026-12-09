import {act, fireEvent, render} from '@testing-library/react'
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
    let announce = () => {}

    function Demo() {
      const ref = useRef<HTMLDivElement>(null)
      const controller = useAnnounce(ref)
      announce = controller.announce
      return <div ref={ref} />
    }

    render(<Demo />)
    const innerTextSpy = vi.spyOn(HTMLElement.prototype, 'innerText', 'get')

    act(() => announce())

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

  it('deduplicates based on rendered element text', async () => {
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo({hiddenText}: {hiddenText: string}) {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      return (
        <>
          <div ref={ref}>
            Saved<span style={{display: 'none'}}>{hiddenText}</span>
          </div>
          <button type="button" onClick={() => announce()}>
            Announce
          </button>
        </>
      )
    }

    const {rerender} = render(<Demo hiddenText="first" />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))

    rerender(<Demo hiddenText="second" />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))

    expect(announceSpy).toHaveBeenCalledTimes(1)
  })

  it('announces when rendered text changes without changing textContent', async () => {
    const liveRegion = getLiveRegion()
    const announceSpy = vi.spyOn(liveRegion, 'announce')

    function Demo({showAdditionalText}: {showAdditionalText: boolean}) {
      const ref = useRef<HTMLDivElement>(null)
      const {announce} = useAnnounce(ref)
      return (
        <>
          <div ref={ref} role="status">
            Saved
            <span style={{display: showAdditionalText ? 'inline' : 'none'}}> updated</span>
          </div>
          <button type="button" onClick={() => announce()}>
            Announce
          </button>
        </>
      )
    }

    const {rerender} = render(<Demo showAdditionalText={false} />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))
    expect(liveRegion.getMessage('polite')).toBe('Saved')

    rerender(<Demo showAdditionalText />)
    const target = document.querySelector<HTMLElement>('[role="status"]')
    expect(target?.textContent).toBe('Saved updated')
    expect(target?.textContent).toBe('Saved updated')
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))

    expect(announceSpy).toHaveBeenCalledTimes(2)
    expect(announceSpy.mock.calls.at(-1)?.[0]).toBe('Saved updated')
    await expect.poll(() => liveRegion.getMessage('polite')).toBe('Saved updated')
  })

  it('does not throw when the existing live region has not been upgraded', async () => {
    const liveRegion = getLiveRegion()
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

    render(<Demo />)
    await userEvent.click(page.getByRole('button', {name: 'Announce'}))

    expect(liveRegion.getMessage('polite')).toBe('')
  })

  it('does not call announce on a newly created legacy live region that lacks the method', async () => {
    const liveRegion = getLiveRegion()
    const originalAnnounce = LiveRegionElement.prototype.announce
    liveRegion.remove()
    Object.defineProperty(LiveRegionElement.prototype, 'announce', {configurable: true, value: undefined})

    try {
      await announceLiveRegion('Saved')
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
      announceFromElement(target)
      expect(announceSpy).not.toHaveBeenCalled()
    } finally {
      Object.defineProperty(liveRegion, 'announce', {configurable: true, value: announce})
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
