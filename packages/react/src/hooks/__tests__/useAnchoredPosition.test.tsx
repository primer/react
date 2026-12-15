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

it.each(['mounted', 'unmounted', 'replaced', 'constrained', 'unpinned'] as const)(
  'handles pinned height when the floating element is %s before the animation frame',
  async state => {
    const onPositionChange = vi.fn()
    let position = {top: 100, left: 0, anchorSide: 'outside-top' as const, anchorAlign: 'start' as const}
    const getAnchoredPositionMock = vi
      .mocked(getAnchoredPosition)
      .mockReset()
      .mockImplementation(() => position)
    const actualGetAnchoredPosition = (
      await vi.importActual<{getAnchoredPosition: GetAnchoredPosition}>('@primer/behaviors')
    ).getAnchoredPosition

    const PositionComponent = ({
      overlay = 'original',
      pinPosition = true,
    }: {
      overlay?: 'original' | 'unmounted' | 'replacement'
      pinPosition?: boolean
    }) => {
      const floatingElementRef = React.useRef<HTMLDivElement>(null)
      const anchorElementRef = React.useRef<HTMLDivElement>(null)
      const {position: anchoredPosition} = useAnchoredPosition(
        {floatingElementRef, anchorElementRef, pinPosition, side: 'outside-top', onPositionChange},
        [pinPosition],
      )

      return (
        <div>
          {overlay !== 'unmounted' && (
            <div
              key={overlay}
              data-testid="floating"
              data-top={anchoredPosition?.top}
              ref={floatingElementRef}
              style={{height: overlay === 'original' ? '100px' : '20px'}}
            />
          )}
          <div data-testid="anchor" ref={anchorElementRef} />
        </div>
      )
    }

    const {rerender} = render(<PositionComponent />)
    const floatingElement = page.getByTestId('floating').element() as HTMLDivElement
    const anchorElement = page.getByTestId('anchor').element()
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

    vi.useFakeTimers({toFake: ['requestAnimationFrame', 'cancelAnimationFrame']})
    const nextFrame = () =>
      act(() => {
        vi.advanceTimersToNextFrame()
      })

    try {
      floatingElement.style.height = '50px'
      if (state === 'constrained') floatingElement.style.maxHeight = '50px'
      position = {top: 120, left: 0, anchorSide: 'outside-top', anchorAlign: 'start'}
      fireEvent.scroll(window)
      nextFrame()
      expect(floatingElement).toHaveAttribute('data-top', '100')

      if (state === 'unmounted') rerender(<PositionComponent overlay="unmounted" />)
      if (state === 'replaced') rerender(<PositionComponent overlay="replacement" />)
      if (state === 'unpinned') rerender(<PositionComponent pinPosition={false} />)

      nextFrame()

      if (state === 'unmounted') {
        expect(floatingElement).not.toBeInTheDocument()
      } else if (state === 'replaced') {
        fireEvent.scroll(window)
        nextFrame()
        nextFrame()
        expect(page.getByTestId('floating').element().clientHeight).toBe(20)
        expect(onPositionChange).toHaveBeenLastCalledWith(position)
      } else if (state === 'unpinned') {
        expect(floatingElement.clientHeight).toBe(50)
        expect(floatingElement).toHaveAttribute('data-top', '120')
      } else if (state === 'constrained') {
        expect(floatingElement.clientHeight).toBe(50)
        expect(floatingElement).toHaveAttribute('data-top', '120')
        position = {...position, top: 140}
        fireEvent.scroll(window)
        nextFrame()
        expect(floatingElement).toHaveAttribute('data-top', '140')
      } else {
        expect(floatingElement.style.height).toBe('100px')
        expect(floatingElement).toHaveAttribute('data-top', '100')
      }
    } finally {
      vi.useRealTimers()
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
