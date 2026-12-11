import {render, waitFor, act, fireEvent} from '@testing-library/react'
import {it, expect, vi, describe} from 'vitest'
import {page} from 'vitest/browser'
import React from 'react'
import {getAnchoredPosition} from '@primer/behaviors'
import type {AnchorPosition, PositionSettings} from '@primer/behaviors'
import {useAnchoredPosition} from '../../hooks/useAnchoredPosition'

type GetAnchoredPosition = (
  floatingElement: Element,
  anchorElement: DOMRect | Element,
  settings?: Partial<PositionSettings>,
) => AnchorPosition

vi.mock('@primer/behaviors', async () => {
  const actual = await vi.importActual<{getAnchoredPosition: GetAnchoredPosition}>('@primer/behaviors')
  return {
    ...actual,
    getAnchoredPosition: vi.fn(actual.getAnchoredPosition),
  }
})

const Component = ({callback}: {callback: (hookReturnValue: ReturnType<typeof useAnchoredPosition>) => void}) => {
  const floatingElementRef = React.useRef<HTMLDivElement>(null)
  const anchorElementRef = React.useRef<HTMLDivElement>(null)
  callback(useAnchoredPosition({floatingElementRef, anchorElementRef}))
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

it.each([
  {shouldUnmountFloatingElement: true, floatingElementState: 'unmounted'},
  {shouldUnmountFloatingElement: false, floatingElementState: 'mounted'},
])(
  'restores pinned height when the floating element is $floatingElementState before the animation frame',
  async ({shouldUnmountFloatingElement}) => {
    const frameCallbacks: FrameRequestCallback[] = []
    let position = {top: 100, left: 0, anchorSide: 'outside-top' as const, anchorAlign: 'start' as const}
    let currentHeight = 100
    const getAnchoredPositionMock = vi
      .mocked(getAnchoredPosition)
      .mockReset()
      .mockImplementation(() => position)
    const actualGetAnchoredPosition = (
      await vi.importActual<{getAnchoredPosition: GetAnchoredPosition}>('@primer/behaviors')
    ).getAnchoredPosition

    const PositionComponent = ({showFloatingElement}: {showFloatingElement: boolean}) => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position: anchoredPosition} = useAnchoredPosition({
        floatingElementRef,
        anchorElementRef,
        pinPosition: true,
        side: 'outside-top',
      })

      return (
        <div>
          {showFloatingElement && (
            <div
              data-testid="floating"
              data-top={anchoredPosition?.top}
              ref={floatingElementRef}
              style={{height: '100px'}}
            />
          )}
          <div data-testid="anchor" ref={anchorElementRef} />
        </div>
      )
    }

    const {rerender} = render(<PositionComponent showFloatingElement />)
    const floatingElement = page.getByTestId('floating').element() as HTMLDivElement
    const anchorElement = page.getByTestId('anchor').element()
    Object.defineProperty(floatingElement, 'clientHeight', {configurable: true, get: () => currentHeight})
    vi.spyOn(anchorElement, 'getBoundingClientRect').mockReturnValue({
      top: 300,
      left: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 300,
      toJSON: () => ({}),
    })

    const requestAnimationFrameSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frameCallbacks.push(callback)
      return frameCallbacks.length
    })

    try {
      floatingElement.style.height = '50px'
      currentHeight = 50
      position = {top: 120, left: 0, anchorSide: 'outside-top', anchorAlign: 'start'}
      fireEvent.scroll(window)
      expect(frameCallbacks).toHaveLength(1)

      act(() => {
        frameCallbacks.shift()?.(0)
      })

      expect(floatingElement).toHaveAttribute('data-top', '100')
      expect(frameCallbacks).toHaveLength(1)

      if (shouldUnmountFloatingElement) rerender(<PositionComponent showFloatingElement={false} />)

      act(() => {
        frameCallbacks.shift()?.(0)
      })

      if (shouldUnmountFloatingElement) {
        expect(floatingElement).not.toBeInTheDocument()
      } else {
        expect(floatingElement.style.height).toBe('100px')
        expect(floatingElement).toHaveAttribute('data-top', '100')
      }
    } finally {
      requestAnimationFrameSpy.mockRestore()
      getAnchoredPositionMock.mockReset().mockImplementation(actualGetAnchoredPosition)
    }
  },
)

describe('scroll recalculation', () => {
  it('should recalculate position when window scrolls', async () => {
    const cb = vi.fn()
    render(<Component callback={cb} />)

    // Wait for initial position calculation to stabilise
    await waitFor(() => {
      expect(cb).toHaveBeenCalledTimes(2)
    })

    const callCountBefore = cb.mock.calls.length

    // Simulate a window scroll event
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    // Wait for rAF-throttled handler to fire and trigger re-render
    await waitFor(() => {
      expect(cb.mock.calls.length).toBeGreaterThan(callCountBefore)
    })
  })

  it('should recalculate position when a scrollable ancestor scrolls', async () => {
    const ScrollableComponent = ({
      callback,
    }: {
      callback: (hookReturnValue: ReturnType<typeof useAnchoredPosition>) => void
    }) => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      callback(useAnchoredPosition({floatingElementRef, anchorElementRef}))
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
    render(<ScrollableComponent callback={cb} />)

    await waitFor(() => {
      expect(cb).toHaveBeenCalledTimes(2)
    })

    const callCountBefore = cb.mock.calls.length
    const scrollContainer = page.getByTestId('scroll-container').element()

    // Simulate scroll on the scrollable ancestor
    act(() => {
      scrollContainer.dispatchEvent(new Event('scroll'))
    })

    // Wait for rAF-throttled handler to fire and trigger re-render
    await waitFor(() => {
      expect(cb.mock.calls.length).toBeGreaterThan(callCountBefore)
    })
  })
})
