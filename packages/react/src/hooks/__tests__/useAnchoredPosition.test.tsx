import {render, waitFor, act} from '@testing-library/react'
import {it, expect, vi, describe, beforeEach, afterEach, onTestFinished} from 'vitest'
import {page} from 'vitest/browser'
import React, {startTransition} from 'react'
import {createPortal, flushSync} from 'react-dom'
import type {ProfilerOnRenderCallback} from 'react'
import type {AnchorPosition, AnchorSide} from '@primer/behaviors'
import {useAnchoredPosition} from '../../hooks/useAnchoredPosition'

const Component = ({
  callback,
  onPositionChange,
}: {
  callback: (hookReturnValue: ReturnType<typeof useAnchoredPosition>) => void
  onPositionChange?: () => void
}) => {
  const floatingElementRef = React.useRef<HTMLDivElement>(null)
  const anchorElementRef = React.useRef<HTMLDivElement>(null)
  callback(useAnchoredPosition({floatingElementRef, anchorElementRef, onPositionChange}))
  return (
    <div style={{position: 'absolute'}}>
      <div
        style={{position: 'absolute', top: '20px', left: '20px', height: '50px', width: '50px'}}
        ref={floatingElementRef}
      />
      <div ref={anchorElementRef} />
    </div>
  )
}

it('should should return a position', async () => {
  const cb = vi.fn()
  render(<Component callback={cb} />)

  await waitFor(() => {
    expect(cb).toHaveBeenCalledTimes(2)
    expect(cb.mock.calls[1][0]['position']).toMatchInlineSnapshot(`
    {
      "anchorAlign": "start",
      "anchorSide": "outside-bottom",
      "left": 0,
      "top": 4,
    }
  `)
  })
})

it('should defer initial updatePosition to useEffect when overlay is closed on mount', async () => {
  // When no floating element is present (overlay closed), the initial
  // updatePosition call should be deferred from useLayoutEffect to useEffect.
  // We verify this by checking that onPositionChange has NOT been called by
  // the time the component's own useLayoutEffect runs (which fires after the
  // hook's useLayoutEffect in declaration order).
  const onPositionChange = vi.fn()
  const layoutPhaseCheck = vi.fn()

  const ClosedOverlayComponent = ({
    onPositionChangeProp,
    onLayoutEffect,
  }: {
    onPositionChangeProp: typeof onPositionChange
    onLayoutEffect: (calledDuringLayout: boolean) => void
  }) => {
    const floatingElementRef = React.useRef<HTMLDivElement>(null)
    const anchorElementRef = React.useRef<HTMLDivElement>(null)
    useAnchoredPosition({floatingElementRef, anchorElementRef, onPositionChange: onPositionChangeProp})

    // This layout effect runs after the hook's layout effects (declaration order).
    // With the fix, onPositionChange should NOT have been called yet because
    // the initial updatePosition is deferred to useEffect.
    React.useLayoutEffect(() => {
      onLayoutEffect(onPositionChangeProp.mock.calls.length > 0)
    }, [onPositionChangeProp, onLayoutEffect])

    return <div />
  }

  render(<ClosedOverlayComponent onPositionChangeProp={onPositionChange} onLayoutEffect={layoutPhaseCheck} />)

  // onPositionChange should not have fired during the layout phase
  expect(layoutPhaseCheck).toHaveBeenCalledWith(false)

  // After effects run, onPositionChange should have been called with undefined
  await waitFor(() => {
    expect(onPositionChange).toHaveBeenCalledWith(undefined)
  })
})

describe('scroll recalculation', () => {
  it('should recalculate position when window scrolls', async () => {
    const cb = vi.fn()
    const onPositionChange = vi.fn()
    render(<Component callback={cb} onPositionChange={onPositionChange} />)

    // Wait for initial position calculation to stabilise
    await waitFor(() => {
      expect(cb).toHaveBeenCalledTimes(2)
    })
    await waitFor(() => {
      expect(onPositionChange).toHaveBeenCalled()
    })

    const callCountBefore = onPositionChange.mock.calls.length

    // Simulate a window scroll event
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    // The rAF-throttled handler recomputes the position. The position is unchanged,
    // so the recomputation is observable through onPositionChange rather than a re-render.
    await waitFor(() => {
      expect(onPositionChange.mock.calls.length).toBeGreaterThan(callCountBefore)
    })
  })

  it('should recalculate position when a scrollable ancestor scrolls', async () => {
    const ScrollableComponent = ({
      callback,
      onPositionChange,
    }: {
      callback: (hookReturnValue: ReturnType<typeof useAnchoredPosition>) => void
      onPositionChange: () => void
    }) => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      callback(useAnchoredPosition({floatingElementRef, anchorElementRef, onPositionChange}))
      return (
        <div data-testid="scroll-container" style={{overflow: 'auto', height: '200px'}}>
          <div style={{height: '1000px'}}>
            <div
              style={{position: 'absolute', top: '20px', left: '20px', height: '50px', width: '50px'}}
              ref={floatingElementRef}
            />
            <div ref={anchorElementRef} />
          </div>
        </div>
      )
    }

    const cb = vi.fn()
    const onPositionChange = vi.fn()
    render(<ScrollableComponent callback={cb} onPositionChange={onPositionChange} />)

    await waitFor(() => {
      expect(cb).toHaveBeenCalledTimes(2)
    })
    await waitFor(() => {
      expect(onPositionChange).toHaveBeenCalled()
    })

    const callCountBefore = onPositionChange.mock.calls.length
    const scrollContainer = page.getByTestId('scroll-container').element()

    // Simulate scroll on the scrollable ancestor
    act(() => {
      scrollContainer.dispatchEvent(new Event('scroll'))
    })

    // The rAF-throttled handler recomputes the position. The position is unchanged,
    // so the recomputation is observable through onPositionChange rather than a re-render.
    await waitFor(() => {
      expect(onPositionChange.mock.calls.length).toBeGreaterThan(callCountBefore)
    })
  })
})

type FixtureProps = {
  side?: AnchorSide
  floatingHeight?: number
  anchorStyle?: React.CSSProperties
  pinPosition?: boolean
  enabled?: boolean
  floatingKey?: string
  floatingMounted?: boolean
  onPositionChange?: (position: AnchorPosition | undefined) => void
}

// The wrapper is the positioned parent. `flow-root` stops the anchor's margin from collapsing out of it.
// The spacer sits above the anchor in normal flow so tests can shift the anchor by resizing it.
const Fixture = ({
  side = 'outside-bottom',
  floatingHeight = 50,
  anchorStyle,
  pinPosition,
  enabled,
  floatingKey,
  floatingMounted = true,
  onPositionChange,
}: FixtureProps) => {
  const floatingElementRef = React.useRef<HTMLDivElement>(null)
  const anchorElementRef = React.useRef<HTMLDivElement>(null)
  const {position} = useAnchoredPosition({
    floatingElementRef,
    anchorElementRef,
    side,
    pinPosition,
    enabled,
    onPositionChange,
  })
  return (
    <div data-testid="wrapper" data-top={position?.top} style={{position: 'relative', display: 'flow-root'}}>
      <div data-testid="spacer" style={{height: 0}} />
      <div
        data-testid="anchor"
        ref={anchorElementRef}
        style={{marginTop: 200, width: 100, height: 20, ...anchorStyle}}
      />
      {floatingMounted ? (
        <div
          key={floatingKey}
          data-testid="floating"
          ref={floatingElementRef}
          data-top={position?.top}
          data-left={position?.left}
          data-side={position?.anchorSide}
          style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: floatingHeight}}
        />
      ) : null}
    </div>
  )
}

// The Profiler must sit above the component that owns the state so that onRender counts its commits.
const Harness = ({onCommit, ...props}: FixtureProps & {onCommit: ProfilerOnRenderCallback}) => (
  <React.Profiler id="fixture" onRender={onCommit}>
    <Fixture {...props} />
  </React.Profiler>
)

const getFloating = () => page.getByTestId('floating').element() as HTMLElement
const getSpacer = () => page.getByTestId('spacer').element() as HTMLElement
const readTop = () => getFloating().getAttribute('data-top')
const readLeft = () => getFloating().getAttribute('data-left')
// Calls the document observer's callback directly, so a recompute can run at a chosen priority.
const captureDocumentObserver = () => {
  let recompute = () => {}
  const NativeObserver = window.ResizeObserver
  vi.spyOn(window, 'ResizeObserver').mockImplementation(
    class extends NativeObserver {
      callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) {
        super(callback)
        this.callback = callback
      }
      observe(target: Element, options?: ResizeObserverOptions) {
        if (target === document.documentElement && !this.observedDocument) {
          this.observedDocument = true
          recompute = () => this.callback([], this)
        }
        super.observe(target, options)
      }
      observedDocument = false
    },
  )
  onTestFinished(() => {
    vi.restoreAllMocks()
  })
  return () => recompute()
}
const nextFrames = async (count: number) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame)
}

describe('re-render behavior', () => {
  const documentSpacers: HTMLElement[] = []

  // The test page gives <body> `min-height: 100vh`, which would hide document height changes
  // and tie the document height to the viewport. Make the document content-sized like a typical page.
  beforeEach(() => {
    document.body.style.minHeight = '0'
  })

  afterEach(() => {
    document.body.style.minHeight = ''
    for (const spacer of documentSpacers.splice(0)) spacer.remove()
  })

  // Waits for the initial position and the resize observers' initial notifications to settle.
  const renderSettled = async (props: FixtureProps) => {
    const onPositionChange = vi.fn(props.onPositionChange)
    const onCommit = vi.fn()
    const result = render(<Harness {...props} onPositionChange={onPositionChange} onCommit={onCommit} />)
    await expect.poll(readTop).not.toBeNull()
    await expect.poll(() => onPositionChange.mock.calls.length).toBeGreaterThan(0)
    return {...result, onPositionChange, onCommit}
  }

  it('does not commit again when the document height changes but the anchor does not move', async () => {
    const {onPositionChange, onCommit} = await renderSettled({})

    const spacer = document.createElement('div')
    documentSpacers.push(spacer)
    document.body.append(spacer)

    const commitsBefore = onCommit.mock.calls.length
    for (const height of [1000, 2000, 500, 3000]) {
      const callsBefore = onPositionChange.mock.calls.length
      spacer.style.height = `${height}px`
      // onPositionChange firing proves the position was recomputed in response to the change
      await expect.poll(() => onPositionChange.mock.calls.length).toBeGreaterThan(callsBefore)
    }

    expect(onCommit).toHaveBeenCalledTimes(commitsBefore)
  })

  it('still calls onPositionChange with the position when a recompute leaves it unchanged', async () => {
    const {onPositionChange, onCommit} = await renderSettled({})
    const commitsBefore = onCommit.mock.calls.length
    const callsBefore = onPositionChange.mock.calls.length

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    await expect.poll(() => onPositionChange.mock.calls.length).toBeGreaterThan(callsBefore)
    expect(onPositionChange).toHaveBeenLastCalledWith(
      expect.objectContaining({anchorSide: 'outside-bottom', top: Number(readTop())}),
    )
    expect(onCommit).toHaveBeenCalledTimes(commitsBefore)
  })

  it('repositions when content above the anchor shifts it', async () => {
    await renderSettled({})
    const topBefore = Number(readTop())

    getSpacer().style.height = '100px'

    await expect.poll(() => Number(readTop())).toBe(topBefore + 100)
  })

  it('repositions when document padding shifts the anchor without resizing the document border box', async () => {
    const root = document.documentElement
    // Positioned at the top of the page, so document padding moves the anchor but not the overlay's containing block.
    const layer = document.createElement('div')
    layer.style.position = 'absolute'
    layer.style.top = '0'
    layer.style.left = '0'
    const PortalFixture = () => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position} = useAnchoredPosition({floatingElementRef, anchorElementRef})
      return (
        <>
          <div ref={anchorElementRef} style={{marginTop: 100, width: 100, height: 20}} />
          {createPortal(
            <div
              data-testid="floating"
              ref={floatingElementRef}
              data-top={position?.top}
              style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: 50}}
            />,
            layer,
          )}
        </>
      )
    }
    document.body.append(layer)
    root.style.boxSizing = 'border-box'
    root.style.height = '2000px'
    try {
      const {unmount} = render(<PortalFixture />)
      await expect.poll(readTop).not.toBeNull()
      await nextFrames(5)
      const topBefore = Number(readTop())

      root.style.paddingTop = '40px'

      await expect.poll(() => Number(readTop())).toBe(topBefore + 40)
      unmount()
    } finally {
      layer.remove()
      root.style.boxSizing = ''
      root.style.height = ''
      root.style.paddingTop = ''
    }
  })

  it('repositions when the floating element size changes', async () => {
    await renderSettled({side: 'outside-top'})
    const topBefore = Number(readTop())

    getFloating().style.height = '100px'

    // An outside-top overlay grows upwards, so its top moves up by the added height
    await expect.poll(() => Number(readTop())).toBe(topBefore - 50)
  })

  it('repositions when the viewport width changes', async () => {
    await page.viewport(1000, 800)
    await renderSettled({anchorStyle: {position: 'absolute', top: 100, left: '50%', marginTop: 0}})
    await expect.poll(readLeft).toBe('500')

    await page.viewport(600, 800)

    await expect.poll(readLeft).toBe('300')
  })

  it('repositions when only the viewport height changes', async () => {
    await page.viewport(1000, 800)
    await renderSettled({anchorStyle: {position: 'absolute', top: '50vh', left: 20, marginTop: 0}})
    await expect.poll(readTop).toBe('424')

    await page.viewport(1000, 500)

    await expect.poll(readTop).toBe('274')
  })

  it('recomputes once when the window and the document both report a viewport change', async () => {
    await page.viewport(1000, 800)
    const {onPositionChange} = await renderSettled({
      anchorStyle: {position: 'absolute', top: 100, left: '50%', marginTop: 0},
    })
    await expect.poll(readLeft).toBe('500')
    await nextFrames(5)
    const callsBefore = onPositionChange.mock.calls.length

    // A width change resizes the document element as well as firing the window resize event
    await page.viewport(600, 800)

    await expect.poll(readLeft).toBe('300')
    await nextFrames(5)
    expect(onPositionChange.mock.calls.length - callsBefore).toBe(1)
  })

  it.each([
    {change: 'by whole pixels', height: '20vh', viewportHeight: 600, floatingHeight: 120},
    // The rounded offsetHeight stays at 80
    {change: 'by a fraction of a pixel', height: '10vh', viewportHeight: 799, floatingHeight: 79.9},
  ])(
    'recomputes once when a viewport change resizes the floating element $change but not the document',
    async ({height, viewportHeight, floatingHeight}) => {
      await page.viewport(1000, 800)
      const {onPositionChange} = await renderSettled({})
      getFloating().style.height = height
      await expect.poll(() => getFloating().getBoundingClientRect().height).toBeGreaterThan(50)
      await nextFrames(5)
      const callsBefore = onPositionChange.mock.calls.length

      await page.viewport(1000, viewportHeight)

      await expect.poll(() => getFloating().getBoundingClientRect().height).toBeCloseTo(floatingHeight, 1)
      await nextFrames(5)
      expect(onPositionChange.mock.calls.length - callsBefore).toBe(1)
    },
  )

  it.each([
    {enabled: true, calls: 1},
    {enabled: false, calls: 0},
  ])(
    'calls onPositionChange $calls time(s) for a viewport change without a floating element when enabled is $enabled',
    async ({enabled, calls}) => {
      await page.viewport(1000, 800)
      const onPositionChange = vi.fn()
      render(
        <Harness floatingMounted={false} enabled={enabled} onPositionChange={onPositionChange} onCommit={vi.fn()} />,
      )
      await nextFrames(5)
      const callsBefore = onPositionChange.mock.calls.length

      await page.viewport(600, 800)

      if (calls) await expect.poll(() => onPositionChange.mock.calls.length).toBeGreaterThan(callsBefore)
      await nextFrames(5)
      expect(onPositionChange.mock.calls.length - callsBefore).toBe(calls)
    },
  )

  it('keeps following a floating element that a child replaces without rendering the hook owner', async () => {
    let swap = () => {}
    const SwappingChild = ({
      floatingRef,
      position,
    }: {
      floatingRef: React.Ref<HTMLDivElement>
      position: AnchorPosition | undefined
    }) => {
      const [key, setKey] = React.useState('first')
      React.useEffect(() => {
        swap = () => setKey('second')
      }, [])
      return (
        <div
          key={key}
          data-testid="floating"
          ref={floatingRef}
          style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: 100}}
        />
      )
    }
    const Owner = () => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position} = useAnchoredPosition({floatingElementRef, anchorElementRef, side: 'outside-top'})
      return (
        <div style={{position: 'relative', display: 'flow-root'}}>
          <div data-testid="anchor" ref={anchorElementRef} style={{marginTop: 200, width: 100, height: 20}} />
          <SwappingChild floatingRef={floatingElementRef} position={position} />
        </div>
      )
    }
    // Observing the new element from an observer callback must not leave notifications undelivered.
    const errors: string[] = []
    const onError = (event: ErrorEvent) => errors.push(event.message)
    window.addEventListener('error', onError)
    onTestFinished(() => window.removeEventListener('error', onError))
    render(<Owner />)
    const anchor = page.getByTestId('anchor').element()
    const gap = () => anchor.getBoundingClientRect().top - getFloating().getBoundingClientRect().bottom
    await expect.poll(gap).toBe(4)
    const first = getFloating()

    act(() => swap())
    expect(getFloating()).not.toBe(first)
    await nextFrames(5)
    expect(gap()).toBe(4)

    getFloating().style.height = '50px'
    await expect.poll(gap).toBe(4)

    getFloating().style.height = '150px'
    await expect.poll(gap).toBe(4)
    await nextFrames(2)
    expect(errors).toEqual([])
  })

  it('clears the position and notifies once when the floating element is removed', async () => {
    const {rerender, onPositionChange, onCommit} = await renderSettled({})
    await nextFrames(5)
    onPositionChange.mockClear()

    rerender(<Harness floatingMounted={false} onPositionChange={onPositionChange} onCommit={onCommit} />)
    await expect.poll(() => onPositionChange.mock.calls.length).toBe(1)
    await nextFrames(5)

    expect(onPositionChange.mock.calls).toEqual([[undefined]])
    expect(page.getByTestId('wrapper').element().getAttribute('data-top')).toBeNull()

    // Without a floating element, repeated recomputes leave nothing to render. React may render once to find that out.
    const recompute = async () => {
      act(() => {
        window.dispatchEvent(new Event('resize'))
      })
      await nextFrames(5)
    }
    await recompute()
    onCommit.mockClear()
    await recompute()
    await recompute()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('keeps the gap to the anchor while the viewport height changes continuously', async () => {
    await page.viewport(1000, 800)
    await renderSettled({side: 'outside-top', anchorStyle: {position: 'fixed', bottom: 20, marginTop: 0}})
    const anchor = page.getByTestId('anchor').element()
    const gap = () => anchor.getBoundingClientRect().top - getFloating().getBoundingClientRect().bottom
    await expect.poll(gap).toBe(4)

    const gaps: number[] = []
    for (let height = 790; height >= 600; height -= 10) {
      await page.viewport(1000, height)
      await nextFrames(1)
      gaps.push(gap())
    }

    // The position follows within a frame of each step rather than once the resizing stops.
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(-6)
    await expect.poll(gap).toBe(4)
  })

  it('reports a burst of floating element replacements like a single one', async () => {
    const {rerender, onPositionChange, onCommit} = await renderSettled({floatingKey: 'key-0'})
    await nextFrames(5)
    const callsBefore = onPositionChange.mock.calls.length

    for (let i = 1; i <= 20; i++) {
      flushSync(() => {
        rerender(<Harness floatingKey={`key-${i}`} onPositionChange={onPositionChange} onCommit={onCommit} />)
      })
    }
    await nextFrames(5)

    // Once for the removed element that was observed and once for the last replacement, as for a single replacement.
    expect(onPositionChange.mock.calls.length - callsBefore).toBe(2)
  })

  it('stops observing a removed floating element that reports no removal', async () => {
    const observed = new Map<ResizeObserver, Set<Element>>()
    const NativeObserver = window.ResizeObserver
    vi.spyOn(window, 'ResizeObserver').mockImplementation(
      class extends NativeObserver {
        observe(target: Element, options?: ResizeObserverOptions) {
          observed.set(this, (observed.get(this) ?? new Set()).add(target))
          super.observe(target, options)
        }
        disconnect() {
          observed.delete(this)
          super.disconnect()
        }
      },
    )
    onTestFinished(() => {
      vi.restoreAllMocks()
    })
    const {rerender, onPositionChange, onCommit} = await renderSettled({floatingKey: 'first'})
    // A zero-sized element reports nothing when it is removed.
    getFloating().style.display = 'none'
    await nextFrames(5)
    const first = getFloating()

    rerender(<Harness floatingKey="second" onPositionChange={onPositionChange} onCommit={onCommit} />)
    await nextFrames(5)

    expect([...observed.values()].some(targets => targets.has(first))).toBe(false)
  })

  it('keeps following a replacement floating element that renders at the same position', async () => {
    const {rerender, onPositionChange, onCommit} = await renderSettled({
      side: 'outside-top',
      floatingHeight: 100,
      floatingKey: 'first',
    })
    const anchor = page.getByTestId('anchor').element()
    const gap = () => anchor.getBoundingClientRect().top - getFloating().getBoundingClientRect().bottom
    const first = getFloating()
    await nextFrames(5)

    rerender(
      <Harness
        side="outside-top"
        floatingHeight={100}
        floatingKey="second"
        onPositionChange={onPositionChange}
        onCommit={onCommit}
      />,
    )
    expect(getFloating()).not.toBe(first)
    const callsBefore = onPositionChange.mock.calls.length
    // Lets the observers report the replacement before the new element changes size.
    await nextFrames(5)
    expect(gap()).toBe(4)
    // Once for the removed element and once for its replacement.
    expect(onPositionChange.mock.calls.length - callsBefore).toBe(2)

    getFloating().style.height = '50px'
    await expect.poll(gap).toBe(4)

    getFloating().style.height = '150px'
    await expect.poll(gap).toBe(4)
  })

  const renderSuspending = async ({
    containerHeight,
    floatingHeight,
    pinPosition,
  }: {
    containerHeight: number
    floatingHeight: number
    pinPosition?: boolean
  }) => {
    let resolved = false
    let release = () => {}
    const pending = new Promise<void>(resolve => {
      release = () => {
        resolved = true
        resolve()
      }
    })
    const Suspends = ({active}: {active: boolean}) => {
      if (active && !resolved) throw pending
      return null
    }
    let setSuspended: (suspended: boolean) => void = () => {}
    const onPositionChange = vi.fn()
    const recompute = captureDocumentObserver()
    const SuspendingFixture = () => {
      const [suspended, setSuspendedState] = React.useState(false)
      React.useEffect(() => {
        setSuspended = setSuspendedState
      }, [])
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position} = useAnchoredPosition({floatingElementRef, anchorElementRef, onPositionChange, pinPosition})
      // A fixed-height container keeps the document size unchanged when the anchor moves.
      return (
        <div style={{position: 'relative', height: containerHeight}}>
          <div
            data-testid="anchor"
            ref={anchorElementRef}
            style={{position: 'absolute', top: 100, width: 100, height: 20}}
          />
          <div
            data-testid="floating"
            ref={floatingElementRef}
            style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: floatingHeight}}
          />
          <Suspends active={suspended} />
        </div>
      )
    }

    render(
      <React.Suspense fallback="loading">
        <SuspendingFixture />
      </React.Suspense>,
    )
    await expect.poll(() => getFloating().offsetTop).toBe(124)
    await nextFrames(5)
    const anchor = page.getByTestId('anchor').element() as HTMLElement
    // The recompute runs inside the transition, which then suspends before committing the new position.
    const recomputeInSuspendedTransition = (anchorTop: number) => {
      anchor.style.top = `${anchorTop}px`
      startTransition(() => {
        setSuspended(true)
        recompute()
      })
    }
    // Growing the document makes the observer recompute outside the transition.
    const growDocument = () => {
      const spacer = document.createElement('div')
      documentSpacers.push(spacer)
      spacer.style.height = '1500px'
      document.body.append(spacer)
    }
    const releaseTransition = async () => {
      await act(async () => {
        release()
        await pending
      })
    }
    return {anchor, onPositionChange, recompute, recomputeInSuspendedTransition, growDocument, releaseTransition}
  }

  it('applies an urgent recompute while a transition that computed the same position is suspended', async () => {
    const {onPositionChange, recomputeInSuspendedTransition, growDocument, releaseTransition} = await renderSuspending({
      containerHeight: 400,
      floatingHeight: 50,
    })
    const renderedTop = () => getFloating().offsetTop
    act(() => recomputeInSuspendedTransition(200))
    expect(onPositionChange).toHaveBeenLastCalledWith(expect.objectContaining({top: 224}))
    await nextFrames(5)
    expect(renderedTop()).toBe(124)

    growDocument()
    await expect.poll(renderedTop).toBe(224)

    await releaseTransition()
    expect(renderedTop()).toBe(224)
  })

  it('notifies an urgent same-side recompute while a transition that flipped the side is suspended', async () => {
    await page.viewport(1000, 800)
    const {anchor, onPositionChange, recomputeInSuspendedTransition, growDocument} = await renderSuspending({
      containerHeight: 800,
      floatingHeight: 100,
    })
    // The transition computes a flip above the anchor.
    act(() => recomputeInSuspendedTransition(750))
    await nextFrames(5)
    expect(getFloating().offsetTop).toBe(124)
    onPositionChange.mockClear()

    // An urgent recompute below the anchor again keeps the committed side, which is a same-side change.
    anchor.style.top = '100px'
    growDocument()
    await expect.poll(() => onPositionChange.mock.calls.length).toBe(1)
    expect(onPositionChange).toHaveBeenLastCalledWith(expect.objectContaining({anchorSide: 'outside-bottom', top: 124}))
    await nextFrames(5)
    expect(onPositionChange).toHaveBeenCalledTimes(1)
  })

  it('notifies an urgent same-side recompute made in the same turn as a transition that flipped the side', async () => {
    await page.viewport(1000, 800)
    const {anchor, onPositionChange, recompute, recomputeInSuspendedTransition} = await renderSuspending({
      containerHeight: 800,
      floatingHeight: 100,
    })
    onPositionChange.mockClear()
    act(() => {
      recomputeInSuspendedTransition(750)
      anchor.style.top = '100px'
      recompute()
    })
    await nextFrames(5)

    expect(onPositionChange).toHaveBeenCalledTimes(1)
    expect(onPositionChange).toHaveBeenLastCalledWith(expect.objectContaining({anchorSide: 'outside-bottom', top: 124}))
    expect(getFloating().offsetTop).toBe(124)
  })

  it('notifies a same-side recompute from a descendant layout effect during the commit that flips the side', async () => {
    await page.viewport(1000, 800)
    const recompute = captureDocumentObserver()
    // Descendant layout effects run before the hook's own effects in the same commit.
    const RecomputeOnSideChange = ({side}: {side?: string}) => {
      React.useLayoutEffect(() => {
        if (side) recompute()
      }, [side])
      return null
    }
    const onPositionChange = vi.fn()
    const Owner = () => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position} = useAnchoredPosition({floatingElementRef, anchorElementRef, onPositionChange})
      return (
        <div style={{position: 'relative', height: 800}}>
          <div
            data-testid="anchor"
            ref={anchorElementRef}
            style={{position: 'absolute', top: 100, width: 100, height: 20}}
          />
          <div
            data-testid="floating"
            ref={floatingElementRef}
            style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: 100}}
          >
            <RecomputeOnSideChange side={position?.anchorSide} />
          </div>
        </div>
      )
    }
    render(<Owner />)
    await expect.poll(() => getFloating().offsetTop).toBe(124)
    await nextFrames(5)
    onPositionChange.mockClear()
    ;(page.getByTestId('anchor').element() as HTMLElement).style.top = '750px'
    act(() => recompute())
    await nextFrames(5)

    expect(onPositionChange).toHaveBeenCalledTimes(1)
    expect(onPositionChange).toHaveBeenLastCalledWith(expect.objectContaining({anchorSide: 'outside-top'}))
  })

  it('does not notify when a flip is undone before React renders it', async () => {
    await page.viewport(1000, 800)
    const {anchor, onPositionChange} = await renderSuspending({containerHeight: 800, floatingHeight: 100})
    onPositionChange.mockClear()
    const floating = getFloating()
    // Created after the hook's document observer, so it reports later in the same frame and the panel's observer
    // reports the new width after it, all before React renders the flip.
    const undo = new ResizeObserver(() => {
      undo.disconnect()
      anchor.style.top = '100px'
      floating.style.width = '65px'
    })
    onTestFinished(() => undo.disconnect())
    undo.observe(document.documentElement)
    anchor.style.top = '750px'
    // Too little to make room below the anchor, but enough for the hook's document observer to recompute.
    const spacer = document.createElement('div')
    documentSpacers.push(spacer)
    spacer.style.height = '1px'
    document.body.append(spacer)
    await nextFrames(5)

    expect(floating.offsetTop).toBe(124)
    expect(onPositionChange).not.toHaveBeenCalled()
  })

  it('reports urgent recomputes once each and in order while a transition that flipped the side is suspended', async () => {
    await page.viewport(1000, 800)
    const {anchor, onPositionChange, recompute, recomputeInSuspendedTransition, releaseTransition} =
      await renderSuspending({containerHeight: 800, floatingHeight: 100})
    onPositionChange.mockClear()
    act(() => {
      recomputeInSuspendedTransition(750)
      anchor.style.top = '100px'
      recompute()
      anchor.style.top = '130px'
      recompute()
    })
    await nextFrames(5)
    expect(onPositionChange.mock.calls.map(([position]) => position?.top)).toEqual([124, 154])

    await releaseTransition()
    await nextFrames(5)
    expect(onPositionChange).toHaveBeenCalledTimes(2)
    expect(getFloating().offsetTop).toBe(154)
  })

  it('does not pin the height for a flip above the anchor that a suspended transition holds back', async () => {
    await page.viewport(1000, 800)
    const {anchor, recompute, recomputeInSuspendedTransition} = await renderSuspending({
      containerHeight: 800,
      floatingHeight: 100,
      pinPosition: true,
    })
    act(() => recomputeInSuspendedTransition(750))
    await nextFrames(5)
    expect(getFloating().offsetTop).toBe(124)

    anchor.style.top = '100px'
    getFloating().style.height = '50px'
    act(() => recompute())
    await nextFrames(5)

    expect(getFloating().offsetHeight).toBe(50)
    expect(getFloating().offsetTop).toBe(124)
  })

  it('notifies a side flip that a second recompute in the same frame measures again', async () => {
    await page.viewport(1000, 800)
    const {anchor, onPositionChange, recompute} = await renderSuspending({containerHeight: 800, floatingHeight: 100})
    onPositionChange.mockClear()
    anchor.style.top = '750px'
    act(() => {
      recompute()
      recompute()
    })
    await nextFrames(5)

    expect(onPositionChange).toHaveBeenCalledTimes(1)
    expect(onPositionChange).toHaveBeenLastCalledWith(expect.objectContaining({anchorSide: 'outside-top', top: 646}))
  })

  describe('a recompute from a descendant layout effect in the commit that changes the settings', () => {
    const renderWithDescendantRecompute = async (recomputeFrom: 'document observer' | 'window resize') => {
      const recomputeFromObserver = captureDocumentObserver()
      const recompute = () =>
        recomputeFrom === 'document observer' ? recomputeFromObserver() : window.dispatchEvent(new Event('resize'))
      // Descendant layout effects run before the hook's own effects in the same commit.
      const Recompute = ({token}: {token: number}) => {
        React.useLayoutEffect(() => {
          if (token) recompute()
        }, [token])
        return null
      }
      const Owner = ({
        token,
        enabled,
        anchorOffset,
        onPositionChange,
      }: {
        token: number
        enabled: boolean
        anchorOffset: number
        onPositionChange: (position?: AnchorPosition) => void
      }) => {
        const floatingElementRef = React.useRef<HTMLDivElement>(null)
        const anchorElementRef = React.useRef<HTMLDivElement>(null)
        const {position} = useAnchoredPosition({
          floatingElementRef,
          anchorElementRef,
          onPositionChange,
          enabled,
          anchorOffset,
        })
        return (
          <div style={{position: 'relative', height: 400}}>
            <div ref={anchorElementRef} style={{position: 'absolute', top: 100, width: 100, height: 20}} />
            <div
              data-testid="floating"
              ref={floatingElementRef}
              style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: 50}}
            >
              <Recompute token={token} />
            </div>
          </div>
        )
      }
      const first = vi.fn()
      const {rerender} = render(<Owner token={0} enabled anchorOffset={4} onPositionChange={first} />)
      await expect.poll(() => getFloating().offsetTop).toBe(124)
      await nextFrames(5)
      first.mockClear()
      return {first, rerender: (props: React.ComponentProps<typeof Owner>) => rerender(<Owner {...props} />)}
    }

    it.each(['document observer', 'window resize'] as const)(
      'calls the new callback with the new settings (%s)',
      async recomputeFrom => {
        const {first, rerender} = await renderWithDescendantRecompute(recomputeFrom)
        const second = vi.fn()
        act(() => rerender({token: 1, enabled: true, anchorOffset: 36, onPositionChange: second}))
        await nextFrames(5)

        expect(first).not.toHaveBeenCalled()
        // Once for the descendant's recompute and once for the hook's own recompute with the new settings.
        expect(second.mock.calls.map(([position]) => position?.top)).toEqual([156, 156])
      },
    )

    it.each(['document observer', 'window resize'] as const)(
      'does not recompute once disabled (%s)',
      async recomputeFrom => {
        const {first, rerender} = await renderWithDescendantRecompute(recomputeFrom)
        act(() => rerender({token: 1, enabled: false, anchorOffset: 36, onPositionChange: first}))
        await nextFrames(5)

        expect(first).not.toHaveBeenCalled()
      },
    )
  })

  it('restores the pinned height instead of moving when an outside-top overlay shrinks', async () => {
    await renderSettled({side: 'outside-top', floatingHeight: 100, pinPosition: true})
    const topBefore = readTop()

    getFloating().style.height = '50px'

    await expect.poll(() => getFloating().style.height).toBe('100px')
    expect(readTop()).toBe(topBefore)
  })

  it('keeps the gap to the anchor when a height cap stops the pinned height from being restored', async () => {
    await renderSettled({side: 'outside-top', floatingHeight: 100, pinPosition: true})
    await nextFrames(5)
    const anchor = page.getByTestId('anchor').element()
    const gap = () => anchor.getBoundingClientRect().top - getFloating().getBoundingClientRect().bottom
    expect(gap()).toBe(4)

    getFloating().style.maxHeight = '50px'

    await expect.poll(gap).toBe(4)
    expect(getFloating().clientHeight).toBe(50)

    getFloating().style.maxHeight = ''

    await expect.poll(() => getFloating().clientHeight).toBe(100)
    await expect.poll(gap).toBe(4)
  })

  it('does not pin a reopened floating element to the height of the previous one', async () => {
    const {rerender, onPositionChange, onCommit} = await renderSettled({
      side: 'outside-top',
      floatingHeight: 100,
      pinPosition: true,
      floatingKey: 'first',
    })
    const topBefore = Number(readTop())
    const rerenderWith = (props: FixtureProps) =>
      rerender(
        <Harness side="outside-top" pinPosition onPositionChange={onPositionChange} onCommit={onCommit} {...props} />,
      )

    // Mirrors AnchoredOverlay: the floating element unmounts while closed and a new, shorter one mounts on reopen
    rerenderWith({enabled: false, floatingHeight: 100, floatingKey: 'first'})
    rerenderWith({enabled: false, floatingHeight: 50, floatingKey: 'second'})
    rerenderWith({enabled: true, floatingHeight: 50, floatingKey: 'second'})

    // An outside-top overlay sits above its anchor, so a shorter one has a lower top
    await expect.poll(() => Number(readTop())).toBe(topBefore + 50)
    await new Promise(resolve => requestAnimationFrame(resolve))
    // The fixture renders the new height inline, so anything else is a pin to the old height
    expect(getFloating().style.height).toBe('50px')
  })

  describe('closing before the pinned height is restored', () => {
    // Holds back animation frames scheduled after this call so the test decides when they run.
    const holdAnimationFrames = () => {
      const queued = new Map<number, FrameRequestCallback>()
      let nextId = 1
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
        queued.set(nextId, callback)
        return nextId++
      })
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
        queued.delete(id)
      })
      return {
        pending: () => queued.size,
        requested: () => nextId - 1,
        run: () => {
          const callbacks = [...queued.values()]
          queued.clear()
          for (const callback of callbacks) callback(performance.now())
        },
      }
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    const shrinkWhilePinned = async () => {
      const result = await renderSettled({side: 'outside-top', floatingHeight: 100, pinPosition: true})
      const frames = holdAnimationFrames()
      const runFrames = frames.run
      const requestedFrames = frames.requested
      const topBefore = readTop()
      getFloating().style.height = '50px'
      // The shrink is detected and the height restoration is scheduled, but has not run yet
      await expect.poll(frames.pending).toBeGreaterThan(0)
      const rerenderWith = (props: FixtureProps) =>
        result.rerender(
          <Harness
            side="outside-top"
            pinPosition
            onPositionChange={result.onPositionChange}
            onCommit={result.onCommit}
            {...props}
          />,
        )
      return {runFrames, requestedFrames, rerenderWith, topBefore, ...result}
    }

    it('does not throw when the overlay closes before the frame runs', async () => {
      const {runFrames, rerenderWith} = await shrinkWhilePinned()

      rerenderWith({enabled: false, floatingMounted: false})

      expect(() => runFrames()).not.toThrow()
    })

    it('does not resize a replacement element when the overlay reopens before the frame runs', async () => {
      const {runFrames, rerenderWith} = await shrinkWhilePinned()

      rerenderWith({enabled: false, floatingMounted: false})
      rerenderWith({enabled: true, floatingHeight: 30, floatingKey: 'second'})
      runFrames()

      expect(getFloating().style.height).toBe('30px')
    })

    it('restores the original height and keeps the top when it shrinks again before the frame runs', async () => {
      const {runFrames, requestedFrames, topBefore, onCommit} = await shrinkWhilePinned()
      const commitsBefore = onCommit.mock.calls.length
      const requestedBefore = requestedFrames()

      getFloating().style.height = '30px'
      // The recompute for the second shrink schedules its own restoration
      await expect.poll(requestedFrames).toBeGreaterThan(requestedBefore)
      expect(readTop()).toBe(topBefore)
      expect(onCommit).toHaveBeenCalledTimes(commitsBefore)

      runFrames()

      expect(getFloating().style.height).toBe('100px')
      expect(readTop()).toBe(topBefore)
    })

    it('does not shrink a floating element that grew back before the frame runs', async () => {
      const {runFrames} = await shrinkWhilePinned()

      getFloating().style.height = '120px'
      runFrames()

      expect(getFloating().style.height).toBe('120px')
    })

    it('restores the newly measured height when it grew past the pending height and shrinks again', async () => {
      const {runFrames, requestedFrames, topBefore} = await shrinkWhilePinned()

      getFloating().style.height = '120px'
      // An outside-top overlay grows upwards, so its top moves up by the added height
      await expect.poll(() => Number(readTop())).toBe(Number(topBefore) - 20)
      const topGrown = readTop()
      const requestedBefore = requestedFrames()

      getFloating().style.height = '110px'
      await expect.poll(requestedFrames).toBeGreaterThan(requestedBefore)
      expect(readTop()).toBe(topGrown)

      runFrames()

      expect(getFloating().style.height).toBe('120px')
      expect(readTop()).toBe(topGrown)
    })

    it('keeps the shrunk height and repositions when pinning is turned off before the frame runs', async () => {
      const {runFrames, rerenderWith, topBefore} = await shrinkWhilePinned()

      rerenderWith({pinPosition: false, floatingHeight: 100})
      runFrames()

      expect(getFloating().style.height).toBe('50px')
      await expect.poll(() => Number(readTop())).toBe(Number(topBefore) + 50)
    })
  })

  describe('low-priority recompute replayed after pinning is turned off', () => {
    let setPinned: (pinned: boolean) => void = () => {}
    let setBump: (n: number) => void = () => {}
    const TransitionFixture = () => {
      const [pinned, setPinnedState] = React.useState(true)
      const [bump, setBumpState] = React.useState(0)
      React.useEffect(() => {
        setPinned = setPinnedState
        setBump = setBumpState
      }, [])
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position} = useAnchoredPosition({
        floatingElementRef,
        anchorElementRef,
        side: 'outside-top',
        pinPosition: pinned,
      })
      return (
        <div style={{position: 'relative', display: 'flow-root'}}>
          <div ref={anchorElementRef} style={{marginTop: 200, width: 100, height: 20}} />
          <div
            data-testid="floating"
            data-bump={bump}
            data-top={position?.top}
            ref={floatingElementRef}
            style={{position: 'absolute', top: position?.top, left: position?.left, width: 50, height: 100}}
          />
        </div>
      )
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('does not restore the old height after pinning was turned off', async () => {
      await page.viewport(1000, 800)
      render(<TransitionFixture />)
      await expect.poll(readTop).not.toBeNull()
      // Lets the viewport change and the resize observers' initial notifications settle, so none lands inside the block below.
      await new Promise(resolve => setTimeout(resolve, 500))

      const queued = new Map<number, FrameRequestCallback>()
      let nextId = 1
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
        queued.set(nextId, callback)
        return nextId++
      })
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
        queued.delete(id)
      })

      const floating = getFloating()
      // One act scope so nothing low-priority renders before pinning is turned off.
      act(() => {
        floating.style.height = '50px'
        // A pending transition on the same component keeps the next position update from being computed eagerly.
        startTransition(() => setBump(1))
        startTransition(() => {
          window.dispatchEvent(new Event('resize'))
        })
        flushSync(() => setPinned(false))
      })
      expect(floating.getAttribute('data-bump')).toBe('1')

      act(() => {
        for (const callback of [...queued.values()]) callback(performance.now())
      })

      expect(floating.style.height).toBe('50px')
    })
  })

  it('repositions when side changes while open', async () => {
    const {rerender, onPositionChange, onCommit} = await renderSettled({})
    expect(getFloating().getAttribute('data-side')).toBe('outside-bottom')

    rerender(<Harness side="outside-top" onPositionChange={onPositionChange} onCommit={onCommit} />)

    await expect.poll(() => getFloating().getAttribute('data-side')).toBe('outside-top')
  })

  it('uses the new side when a resize is dispatched during the commit that changes it', async () => {
    // Its layout effect runs after the hook's, before the hook's passive effects see the new settings.
    const DispatchResize = ({side}: {side: AnchorSide}) => {
      React.useLayoutEffect(() => {
        window.dispatchEvent(new Event('resize'))
      }, [side])
      return null
    }
    const withSide = (side: AnchorSide) => (
      <>
        <Harness side={side} onCommit={vi.fn()} />
        <DispatchResize side={side} />
      </>
    )
    const {rerender} = render(withSide('outside-bottom'))
    await expect.poll(() => getFloating().getAttribute('data-side')).toBe('outside-bottom')
    await nextFrames(2)

    rerender(withSide('outside-top'))

    await expect.poll(() => getFloating().getAttribute('data-side')).toBe('outside-top')
    await nextFrames(5)
    expect(getFloating().getAttribute('data-side')).toBe('outside-top')
  })
})
