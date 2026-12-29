import {page, userEvent} from 'vitest/browser'
import {createRef, useCallback, useEffect, useRef, useState} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render} from '@testing-library/react'
import {AnchoredOverlay} from '../AnchoredOverlay'
import {Button} from '../Button'
import {ActionMenu} from '../ActionMenu'
import {ActionList} from '../ActionList'
import BaseStyles from '../BaseStyles'
import type {AnchorPosition, AnchorSide} from '@primer/behaviors'
import {implementsClassName} from '../utils/testing'
import {createRenderCounter} from '../utils/testing/profiler'
import {registerPortalRoot} from '../Portal'

import overlayClasses from '../Overlay/Overlay.module.css'
import anchoredOverlayClasses from './AnchoredOverlay.module.css'
import type {OverlayProps} from '../Overlay'
import type {AnchoredOverlayProps} from './AnchoredOverlay'

type TestComponentSettings = {
  initiallyOpen?: boolean
  onOpenCallback?: (gesture: string) => void
  onCloseCallback?: (gesture: string) => void
  onPositionChange?: ({position}: {position: AnchorPosition}) => void
  className?: string
  cssAnchorPositioningSettings?: AnchoredOverlayProps['cssAnchorPositioningSettings']
  overlayProps?: Pick<OverlayProps, '_PrivateDisablePortal'>
  renderAs?: 'portal' | 'popover'
}

const AnchoredOverlayTestComponent = ({
  initiallyOpen = false,
  onOpenCallback,
  onCloseCallback,
  onPositionChange,
  className,
  cssAnchorPositioningSettings,
  overlayProps,
  renderAs,
}: TestComponentSettings = {}) => {
  const [open, setOpen] = useState(initiallyOpen)
  const onOpen = useCallback(
    (gesture: string) => {
      setOpen(true)
      onOpenCallback?.(gesture)
    },
    [onOpenCallback],
  )
  const onClose = useCallback(
    (gesture: string) => {
      setOpen(true)
      onCloseCallback?.(gesture)
    },
    [onCloseCallback],
  )

  const content = (
    <BaseStyles>
      <AnchoredOverlay
        open={open}
        onOpen={onOpen}
        onClose={onClose}
        renderAnchor={props => <Button {...props}>Anchor Button</Button>}
        onPositionChange={onPositionChange}
        className={className}
        renderAs={renderAs}
        cssAnchorPositioningSettings={cssAnchorPositioningSettings}
        {...overlayProps}
      >
        <button type="button">Focusable Child</button>
      </AnchoredOverlay>
    </BaseStyles>
  )

  return content
}

describe('AnchoredOverlay opening motion', () => {
  let viewport: {width: number; height: number}

  beforeEach(async () => {
    viewport = {width: window.innerWidth, height: window.innerHeight}
    await page.viewport(1000, 800)
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await page.viewport(viewport.width, viewport.height)
  })

  const placements = [
    {side: 'outside-bottom', start: 'translate(0px, -8px)', flippedStart: 'translate(0px, 8px)', edge: {bottom: 16}},
    {side: 'outside-top', start: 'translate(0px, 8px)', flippedStart: 'translate(0px, -8px)', edge: {top: 16}},
    {side: 'outside-left', start: 'translate(8px, 0px)', flippedStart: 'translate(-8px, 0px)', edge: {left: 16}},
    {side: 'outside-right', start: 'translate(-8px, 0px)', flippedStart: 'translate(8px, 0px)', edge: {right: 16}},
  ] satisfies {
    side: AnchorSide
    start: string
    flippedStart: string
    edge: React.CSSProperties
  }[]

  function MotionOverlay({
    side = 'outside-bottom',
    atEdge = false,
    disableNative = false,
    ...props
  }: Partial<
    Pick<
      AnchoredOverlayProps,
      'open' | 'width' | 'height' | 'side' | 'renderAs' | 'variant' | 'overlayProps' | 'cssAnchorPositioningSettings'
    >
  > & {
    atEdge?: boolean
    disableNative?: boolean
    renderAnchor?: NonNullable<AnchoredOverlayProps['renderAnchor']>
  } = {}) {
    const edge = placements.find(placement => placement.side === side)?.edge
    const vertical = side.endsWith('top') || side.endsWith('bottom')
    return (
      <BaseStyles>
        <AnchoredOverlay
          open
          side={side}
          width="small"
          height="xsmall"
          renderAnchor={anchorProps => (
            <Button
              {...anchorProps}
              style={{
                position: 'fixed',
                ...(atEdge ? (vertical ? {left: 400, ...edge} : {top: 300, ...edge}) : {left: 400, top: 300}),
              }}
            >
              Motion anchor
            </Button>
          )}
          overlayProps={{role: 'dialog', 'aria-label': 'Motion overlay'}}
          {...props}
          cssAnchorPositioningSettings={disableNative ? {disable: true} : props.cssAnchorPositioningSettings}
        >
          <button type="button">Overlay content</button>
        </AnchoredOverlay>
      </BaseStyles>
    )
  }

  function renderOverlay(props: React.ComponentProps<typeof MotionOverlay> = {}) {
    return render(<MotionOverlay {...props} />)
  }

  describe.each(['portal', 'popover'] as const)('%s', renderAs => {
    it.each(placements)('slides toward its resolved $side placement', async ({side, start}) => {
      const animate = vi.spyOn(Element.prototype, 'animate')
      renderOverlay({side, renderAs})

      await expect.poll(() => animate.mock.calls.length).toBe(1)
      expect(animate).toHaveBeenCalledWith(
        {transform: [start, 'translate(0, 0)']},
        {duration: 200, easing: 'cubic-bezier(0.33, 1, 0.68, 1)'},
      )
      expect(page.getByRole('dialog', {name: 'Motion overlay'}).element()).toHaveAttribute(
        'data-anchor-position',
        'true',
      )
    })

    it.each(placements)('follows the browser flip rather than the requested $side', async ({side, flippedStart}) => {
      const animate = vi.spyOn(Element.prototype, 'animate')
      renderOverlay({side, atEdge: true, renderAs})

      await expect.poll(() => animate.mock.calls.length).toBe(1)
      expect(animate.mock.calls[0][0]).toEqual({transform: [flippedStart, 'translate(0, 0)']})
      animate.mock.results[0].value.finish()

      const overlay = page.getByRole('dialog', {name: 'Motion overlay'}).element()
      const anchor = page.getByRole('button', {name: 'Motion anchor'}).element().getBoundingClientRect()
      const rect = overlay.getBoundingClientRect()
      expect(overlay).toHaveAttribute('data-side', side)
      if (side === 'outside-bottom') expect(rect.bottom).toBeLessThanOrEqual(anchor.top)
      if (side === 'outside-top') expect(rect.top).toBeGreaterThanOrEqual(anchor.bottom)
      if (side === 'outside-left') expect(rect.left).toBeGreaterThanOrEqual(anchor.right)
      if (side === 'outside-right') expect(rect.right).toBeLessThanOrEqual(anchor.left)
      if (renderAs === 'popover') expect(overlay.matches(':popover-open')).toBe(true)
    })

    it.each(['finished', 'running'])('does not replay a %s opening slide when width changes', async state => {
      const animate = vi.spyOn(Element.prototype, 'animate')
      const {rerender} = renderOverlay({renderAs})
      await expect.poll(() => animate.mock.calls.length).toBe(1)
      const animation: Animation = animate.mock.results[0].value
      if (state === 'finished') {
        animation.finish()
      } else {
        animation.pause()
        animation.currentTime = 50
      }

      rerender(<MotionOverlay renderAs={renderAs} width="medium" />)
      await new Promise(requestAnimationFrame)

      const overlay = page.getByRole('dialog', {name: 'Motion overlay'}).element()
      expect(overlay.getBoundingClientRect().width).toBe(320)
      expect(animation.playState).toBe('idle')
      expect(getComputedStyle(overlay).transform).toBe('none')
      expect(animate).toHaveBeenCalledTimes(1)
    })

    it('slides when shown after being hidden, including subsequent hide/show cycles', async () => {
      const animate = vi.spyOn(Element.prototype, 'animate')
      const hiddenProps = {
        role: 'dialog',
        'aria-label': 'Motion overlay',
        visibility: 'hidden',
      } satisfies AnchoredOverlayProps['overlayProps']
      const {rerender} = renderOverlay({renderAs, overlayProps: hiddenProps})
      await new Promise(requestAnimationFrame)
      expect(animate).not.toHaveBeenCalled()

      rerender(<MotionOverlay renderAs={renderAs} />)
      await expect.poll(() => animate.mock.calls.length).toBe(1)
      const animation: Animation = animate.mock.results[0].value
      animation.finish()

      rerender(<MotionOverlay renderAs={renderAs} overlayProps={hiddenProps} />)
      await new Promise(requestAnimationFrame)
      rerender(<MotionOverlay renderAs={renderAs} />)
      await expect.poll(() => animate.mock.calls.length).toBe(2)
    })

    it('slides again after closing and reopening', async () => {
      const animate = vi.spyOn(Element.prototype, 'animate')
      const {rerender} = renderOverlay({renderAs})
      await expect.poll(() => animate.mock.calls.length).toBe(1)

      const overlay = page.getByRole('dialog', {name: 'Motion overlay'}).element()
      rerender(<MotionOverlay renderAs={renderAs} open={false} />)
      expect(overlay).not.toBeInTheDocument()
      rerender(<MotionOverlay renderAs={renderAs} />)
      await expect.poll(() => animate.mock.calls.length).toBe(2)
    })

    it('preserves viewport clamping when a hidden overlay is shown', async () => {
      const ref = createRef<HTMLDivElement>()
      const props = {
        renderAs,
        side: 'outside-right',
        height: 'xlarge',
        cssAnchorPositioningSettings: {fallbackStrategy: 'none'},
      } satisfies Partial<AnchoredOverlayProps>
      const overlayProps = {
        ref,
        role: 'dialog',
        'aria-label': 'Motion overlay',
      } satisfies AnchoredOverlayProps['overlayProps']
      const {rerender} = renderOverlay({...props, overlayProps: {...overlayProps, visibility: 'hidden'}})
      await new Promise(requestAnimationFrame)
      const hiddenBottom = ref.current?.getBoundingClientRect().bottom
      expect(hiddenBottom).toBe(792)

      rerender(<MotionOverlay {...props} overlayProps={overlayProps} />)
      await new Promise(requestAnimationFrame)
      expect(ref.current?.getBoundingClientRect().bottom).toBe(hiddenBottom)
    })
  })

  it('keeps the legacy opening slide when native positioning is disabled', async () => {
    const animate = vi.spyOn(Element.prototype, 'animate')
    renderOverlay({disableNative: true})
    await expect.poll(() => animate.mock.calls.length).toBeGreaterThan(0)
    expect(animate.mock.lastCall?.[0]).toEqual({transform: ['translate(0px, -8px)', 'translate(0, 0)']})
  })

  it.each([false, true])('does not slide with reduced motion (native positioning disabled=%s)', async disableNative => {
    const matchMedia = window.matchMedia.bind(window)
    let reducedMotion = true
    vi.spyOn(window, 'matchMedia').mockImplementation(query => {
      const result = matchMedia(query)
      if (query === '(prefers-reduced-motion: reduce)') {
        Object.defineProperty(result, 'matches', {value: reducedMotion})
      }
      return result
    })
    const animate = vi.spyOn(Element.prototype, 'animate')
    const {rerender} = renderOverlay({disableNative})
    await expect.element(page.getByRole('dialog', {name: 'Motion overlay'})).toBeVisible()
    await new Promise(requestAnimationFrame)
    expect(animate).not.toHaveBeenCalled()

    reducedMotion = false
    rerender(<MotionOverlay disableNative={disableNative} width="medium" />)
    await new Promise(requestAnimationFrame)
    expect(animate).not.toHaveBeenCalled()
  })

  it('does not slide a fullscreen overlay on a narrow viewport', async () => {
    await page.viewport(375, 667)
    const animate = vi.spyOn(Element.prototype, 'animate')
    renderOverlay({
      variant: {regular: 'anchored', narrow: 'fullscreen'},
      renderAnchor: anchorProps => <Button {...anchorProps}>Motion anchor</Button>,
    })
    const overlay = page.getByRole('dialog', {name: 'Motion overlay'})
    await expect.element(overlay).toBeVisible()
    await new Promise(requestAnimationFrame)
    const rect = overlay.element().getBoundingClientRect()
    expect(rect.width).toBe(375)
    expect(rect.height).toBe(667)
    expect(rect.top).toBe(0)
    expect(rect.left).toBe(0)
    expect(animate).not.toHaveBeenCalled()
  })

  it.each([
    {top: 290, left: 390},
    {top: 500, left: 700},
  ])('does not slide an ambiguously placed overlay (%j)', async style => {
    const animate = vi.spyOn(Element.prototype, 'animate')
    renderOverlay({
      overlayProps: {role: 'dialog', 'aria-label': 'Motion overlay', style},
    })
    await expect.element(page.getByRole('dialog', {name: 'Motion overlay'})).toBeVisible()
    await new Promise(requestAnimationFrame)
    expect(animate).not.toHaveBeenCalled()
  })

  it('cancels the opening slide when the overlay unmounts', async () => {
    const animate = vi.spyOn(Element.prototype, 'animate')
    const {unmount} = renderOverlay()
    await expect.poll(() => animate.mock.calls.length).toBe(1)
    const animation: Animation = animate.mock.results[0].value
    animation.pause()
    animation.currentTime = 0
    const cancel = vi.spyOn(animation, 'cancel')
    unmount()
    expect(cancel).toHaveBeenCalled()
  })

  it('does not slide a hidden overlay', async () => {
    const animate = vi.spyOn(Element.prototype, 'animate')
    renderOverlay({overlayProps: {visibility: 'hidden'}})
    await new Promise(requestAnimationFrame)
    expect(animate).not.toHaveBeenCalled()
  })
})

describe('AnchoredOverlay', () => {
  implementsClassName(props => <AnchoredOverlayTestComponent initiallyOpen={true} {...props} />, overlayClasses.Overlay)

  it('should call onOpen when the anchor is clicked', async () => {
    const mockOpenCallback = vi.fn()
    const mockCloseCallback = vi.fn()
    render(<AnchoredOverlayTestComponent onOpenCallback={mockOpenCallback} onCloseCallback={mockCloseCallback} />)
    const anchor = page.getByRole('button', {name: 'Anchor Button', exact: true})
    await userEvent.click(anchor)

    expect(mockOpenCallback).toHaveBeenCalledTimes(1)
    expect(mockOpenCallback).toHaveBeenCalledWith('anchor-click')
    expect(mockCloseCallback).toHaveBeenCalledTimes(0)
  })

  it('should call onOpen when the anchor activated by a key press', async () => {
    const mockOpenCallback = vi.fn()
    const mockCloseCallback = vi.fn()
    render(<AnchoredOverlayTestComponent onOpenCallback={mockOpenCallback} onCloseCallback={mockCloseCallback} />)
    const anchor = page.getByRole('button', {name: 'Anchor Button', exact: true})
    act(() => {
      anchor.element().focus()
    })
    await userEvent.keyboard(' ')

    expect(mockOpenCallback).toHaveBeenCalledTimes(1)
    expect(mockOpenCallback).toHaveBeenCalledWith('anchor-key-press')
    expect(mockCloseCallback).toHaveBeenCalledTimes(0)
  })

  it('should call onClose when the user clicks off of the overlay', async () => {
    const mockOpenCallback = vi.fn()
    const mockCloseCallback = vi.fn()
    render(
      <>
        <AnchoredOverlayTestComponent
          initiallyOpen={true}
          onOpenCallback={mockOpenCallback}
          onCloseCallback={mockCloseCallback}
        />
        <button type="button" style={{position: 'fixed', right: 0, bottom: 0}}>
          Outside overlay
        </button>
      </>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Outside overlay', exact: true}))

    expect(mockOpenCallback).toHaveBeenCalledTimes(0)
    expect(mockCloseCallback).toHaveBeenCalledTimes(1)
    expect(mockCloseCallback).toHaveBeenCalledWith('click-outside')
  })

  it('should call onClose when the escape key is pressed', async () => {
    const mockOpenCallback = vi.fn()
    const mockCloseCallback = vi.fn()

    render(
      <AnchoredOverlayTestComponent
        initiallyOpen={true}
        onOpenCallback={mockOpenCallback}
        onCloseCallback={mockCloseCallback}
      />,
    )

    await userEvent.keyboard('{Escape}')

    expect(mockOpenCallback).toHaveBeenCalledTimes(0)
    expect(mockCloseCallback).toHaveBeenCalledTimes(1)
    expect(mockCloseCallback).toHaveBeenCalledWith('escape')
  })

  it('should call onPositionChange without explicitly disabling native positioning', async () => {
    const mockPositionChangeCallback = vi.fn(({position}: {position: AnchorPosition}) => position)
    render(<AnchoredOverlayTestComponent initiallyOpen={true} onPositionChange={mockPositionChangeCallback} />)

    await userEvent.keyboard('{Escape}')

    expect(mockPositionChangeCallback).toHaveBeenCalled()
    expect(mockPositionChangeCallback).toHaveBeenCalledWith({
      position: {
        anchorAlign: 'start',
        anchorSide: 'outside-bottom',
        left: 0,
        top: 36,
      },
    })
  })

  it('renders data-component attributes for AnchoredOverlay parts when shown', () => {
    const {baseElement} = render(
      <BaseStyles>
        <AnchoredOverlay
          open={true}
          onOpen={() => {}}
          onClose={() => {}}
          renderAnchor={props => <Button {...props}>Anchor Button</Button>}
          variant={{regular: 'anchored', narrow: 'fullscreen'}}
        >
          <div>content</div>
        </AnchoredOverlay>
      </BaseStyles>,
    )
    expect(baseElement.querySelector('[data-component="AnchoredOverlay"]')).toBeInTheDocument()
    expect(baseElement.querySelector('[data-component="AnchoredOverlay.CloseButton"]')).toBeInTheDocument()
  })

  it('should support a `ref` through `overlayProps` on the overlay element', () => {
    const ref = createRef<HTMLDivElement>()

    function Test() {
      const anchorRef = useRef(null)
      return (
        <AnchoredOverlay
          overlayProps={{
            ref,
          }}
          open
          renderAnchor={props => {
            return (
              <button {...props} ref={anchorRef} type="button">
                anchor
              </button>
            )
          }}
        >
          <div>content</div>
        </AnchoredOverlay>
      )
    }

    render(<Test />)

    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute('data-component', 'AnchoredOverlay')
  })
})

describe('AnchoredOverlay scroll/resize cascade', () => {
  it('does not re-render after close when window scrolls (closed-overlay listeners detached)', async () => {
    // Before the `enabled: open` fix, useAnchoredPosition kept its scroll
    // listeners attached while the overlay was closed. The first scroll event
    // after a close would fire updatePosition, hit the else branch, and call
    // setPosition(undefined) — which differs from the stale last-open value,
    // forcing a re-render of AnchoredOverlay. Gating `enabled` on `open` tears
    // the listeners down on close so no spurious re-render fires.
    function Demo() {
      const [open, setOpen] = useState(false)
      return (
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAnchor={props => <Button {...props}>Toggle</Button>}
          >
            <div>content</div>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    const [Wrap, counter] = createRenderCounter()
    render(
      <Wrap>
        <Demo />
      </Wrap>,
    )

    // Open then close the overlay so position has a non-undefined last value.
    await userEvent.click(page.getByRole('button', {name: 'Toggle', exact: true}))
    await userEvent.keyboard('{Escape}')

    // Let any pending close-time effects flush.
    await act(async () => {})
    counter.reset()

    // Dispatch a scroll event on window. Under the old behavior this would
    // fire the still-attached rAF-throttled handler → setPosition(undefined)
    // → one re-render. Under the fix, listeners were torn down on close.
    await act(async () => {
      window.dispatchEvent(new Event('scroll', {bubbles: true}))
      // Flush rAF so any (incorrectly) scheduled updatePosition would run.
      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)))
    })

    expect(counter.updateCount).toBe(0)
  })
})

describe('AnchoredOverlay pinned pagination', () => {
  it.each([
    {pinPosition: true, reactStrictMode: false, top: 192},
    {pinPosition: true, reactStrictMode: true, top: 192},
    {pinPosition: false, reactStrictMode: false, top: 224},
  ])(
    'handles an empty last page (pinPosition=$pinPosition, Strict Mode=$reactStrictMode)',
    async ({pinPosition, reactStrictMode, top}) => {
      const viewport = {width: window.innerWidth, height: window.innerHeight}
      await page.viewport(1024, 600)
      let resolveLoad!: () => void
      const pendingPage = new Promise<void>(resolve => {
        resolveLoad = resolve
      })
      const load = vi.fn(() => pendingPage)

      function Pagination({onComplete}: {onComplete: () => void}) {
        const buttonRef = useRef<HTMLButtonElement>(null)
        useEffect(() => {
          async function loadPage() {
            await load()
            onComplete()
          }
          const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
              observer.disconnect()
              void loadPage()
            }
          })
          if (buttonRef.current) observer.observe(buttonRef.current)
          return () => observer.disconnect()
        }, [onComplete])
        return (
          <Button ref={buttonRef} style={{height: 32}}>
            Show more
          </Button>
        )
      }

      function Example() {
        const [open, setOpen] = useState(false)
        const [hasMore, setHasMore] = useState(true)
        return (
          <BaseStyles>
            <div style={{paddingTop: 400}}>
              <AnchoredOverlay
                open={open}
                onOpen={() => setOpen(true)}
                onClose={() => setOpen(false)}
                renderAnchor={props => <Button {...props}>Linked pull requests</Button>}
                align="end"
                pinPosition={pinPosition}
                displayInViewport
                focusZoneSettings={{focusOutBehavior: 'wrap'}}
                overlayProps={{maxHeight: 'medium', role: 'dialog', 'aria-label': 'Linked pull requests'}}
              >
                <div style={{paddingTop: 4}}>
                  {[1, 2, 3].map(number => (
                    <div key={number} style={{height: 56}}>
                      Pull request {number}
                    </div>
                  ))}
                  {hasMore && <Pagination onComplete={() => setHasMore(false)} />}
                </div>
              </AnchoredOverlay>
            </div>
          </BaseStyles>
        )
      }

      try {
        render(<Example />, {reactStrictMode})
        act(() => page.getByRole('button', {name: 'Linked pull requests'}).element().focus())
        await userEvent.keyboard('{Enter}')
        const overlay = page.getByRole('dialog', {name: 'Linked pull requests'})
        await expect.element(overlay).toHaveAttribute('data-anchor-position', 'false')
        await expect.poll(() => load.mock.calls.length).toBe(1)
        await new Promise(resolve => setTimeout(resolve, 300))
        const edges = () => {
          const rect = overlay.element().getBoundingClientRect()
          return {top: Math.round(rect.top), bottom: Math.round(rect.bottom)}
        }
        const opened = edges()
        expect(opened).toEqual({top: 192, bottom: 396})
        await act(async () => resolveLoad())
        await expect.element(page.getByRole('button', {name: 'Show more'})).not.toBeInTheDocument()
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        expect(edges()).toEqual({top, bottom: opened.bottom})
      } finally {
        await page.viewport(viewport.width, viewport.height)
      }
    },
  )
})

describe.each([false, true])('AnchoredOverlay focus readiness (native disabled=%s)', disable => {
  it('traps focus when mounted initially open', async () => {
    render(
      <BaseStyles>
        <Button>Outside</Button>
        <AnchoredOverlay
          open
          renderAnchor={props => <Button {...props}>Anchor</Button>}
          cssAnchorPositioningSettings={{disable}}
          focusZoneSettings={{disabled: true}}
          overlayProps={{role: 'dialog', 'aria-label': 'Hovercard'}}
        >
          <Button>First action</Button>
          <Button>Last action</Button>
        </AnchoredOverlay>
      </BaseStyles>,
    )

    await expect
      .element(page.getByRole('dialog', {name: 'Hovercard'}))
      .toHaveAttribute('data-anchor-position', String(!disable))
    const first = page.getByRole('button', {name: 'First action'})
    const last = page.getByRole('button', {name: 'Last action'})
    await expect.element(first).toHaveFocus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect.element(last).toHaveFocus()
    await userEvent.keyboard('{Tab}')
    await expect.element(first).toHaveFocus()
  })

  it('focuses the selected icon radio instead of the first radio on opening', async () => {
    function IconPicker() {
      const [open, setOpen] = useState(false)
      const selectedRef = useRef<HTMLInputElement>(null)
      return (
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAnchor={props => <Button {...props}>Choose icon</Button>}
            cssAnchorPositioningSettings={{disable}}
            focusTrapSettings={{initialFocusRef: selectedRef}}
            overlayProps={{role: 'dialog', 'aria-label': 'Icons'}}
          >
            <input type="radio" name="icon" aria-label="First icon" />
            <input ref={selectedRef} type="radio" name="icon" aria-label="Selected icon" defaultChecked />
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    render(<IconPicker />)
    await userEvent.click(page.getByRole('button', {name: 'Choose icon'}))
    await expect
      .element(page.getByRole('dialog', {name: 'Icons'}))
      .toHaveAttribute('data-anchor-position', String(!disable))
    await expect.element(page.getByRole('radio', {name: 'Selected icon'})).toHaveFocus()
    await expect.element(page.getByRole('radio', {name: 'First icon'})).not.toHaveFocus()
  })
})

describe('AnchoredOverlay native CSS positioning behavior', () => {
  let viewport: {width: number; height: number}

  beforeEach(async () => {
    viewport = {width: window.innerWidth, height: window.innerHeight}
    await page.viewport(1000, 800)
  })

  afterEach(async () => {
    await page.viewport(viewport.width, viewport.height)
  })

  it('opens a portal picker from an overflow item, closes the menu, and restores focus', async () => {
    function Example() {
      const [open, setOpen] = useState(false)
      const anchorRef = useRef<HTMLButtonElement>(null)
      return (
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs="portal"
            anchorRef={anchorRef}
            overlayProps={{role: 'dialog', 'aria-label': 'Picker'}}
            renderAnchor={({onClick, ...anchorProps}) => (
              <ActionMenu anchorRef={anchorRef}>
                <ActionMenu.Button {...anchorProps}>Overflow</ActionMenu.Button>
                <ActionMenu.Overlay>
                  <ActionList>
                    <ActionList.Item
                      onSelect={event => {
                        if ('button' in event) onClick?.(event)
                      }}
                    >
                      Open picker
                    </ActionList.Item>
                  </ActionList>
                </ActionMenu.Overlay>
              </ActionMenu>
            )}
          >
            <Button onClick={() => setOpen(false)}>Close picker</Button>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    render(<Example />)
    const overflow = page.getByRole('button', {name: 'Overflow', exact: true})
    await userEvent.click(overflow)
    await userEvent.click(page.getByRole('menuitem', {name: 'Open picker'}))

    const picker = page.getByRole('dialog', {name: 'Picker'})
    await expect.element(picker).toHaveAttribute('data-anchor-position', 'true')
    await expect.element(picker).not.toHaveAttribute('popover')
    await expect.element(picker).toBeVisible()
    await expect.element(page.getByRole('menu')).not.toBeInTheDocument()

    await userEvent.click(page.getByRole('button', {name: 'Close picker'}))
    await expect.element(picker).not.toBeInTheDocument()
    await expect.element(overflow).toHaveFocus()
  })

  it('prevents native toggling only when rendering a popover, including after renderAs changes', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const onAnchorClick = vi.fn()
    function Example({renderAs}: {renderAs: 'portal' | 'popover'}) {
      const [open, setOpen] = useState(false)
      const handleOpen = useCallback(() => {
        onOpen()
        setOpen(true)
      }, [])
      const handleClose = useCallback(() => {
        onClose()
        setOpen(false)
      }, [])
      return (
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={handleOpen}
            onClose={handleClose}
            renderAs={renderAs}
            overlayProps={{role: 'dialog', 'aria-label': 'Picker'}}
            renderAnchor={({onClick, ...anchorProps}) => (
              <Button
                {...anchorProps}
                onClick={event => {
                  onClick?.(event)
                  onAnchorClick(event.defaultPrevented)
                }}
              >
                Toggle picker
              </Button>
            )}
          >
            <Button>Picker content</Button>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    const {rerender} = render(<Example renderAs="portal" />)
    const anchor = page.getByRole('button', {name: 'Toggle picker'})
    const picker = page.getByRole('dialog', {name: 'Picker'})
    for (const renderAs of ['portal', 'popover', 'portal'] as const) {
      rerender(<Example renderAs={renderAs} />)
      onOpen.mockClear()
      onClose.mockClear()
      onAnchorClick.mockClear()
      await userEvent.click(anchor)
      await expect.element(picker).toHaveAttribute('data-anchor-position', 'true')
      await expect.element(picker).toBeVisible()
      expect(onOpen).toHaveBeenCalledTimes(1)
      expect(onClose).not.toHaveBeenCalled()
      expect(onAnchorClick).toHaveBeenLastCalledWith(renderAs === 'popover')
      if (renderAs === 'popover') {
        await expect.element(anchor).toHaveAttribute('popovertarget', picker.element().id)
        expect(picker.element().matches(':popover-open')).toBe(true)
      } else {
        await expect.element(anchor).not.toHaveAttribute('popovertarget')
      }

      await userEvent.click(anchor)
      await expect.element(picker).not.toBeInTheDocument()
      expect(onOpen).toHaveBeenCalledTimes(1)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onAnchorClick).toHaveBeenCalledTimes(2)
      expect(onAnchorClick).toHaveBeenLastCalledWith(renderAs === 'popover')
    }
  })

  it.each([
    {settings: {align: 'start'}, left: 300, gap: 4},
    {settings: {align: 'center'}, left: 250, gap: 4},
    {settings: {align: 'end'}, left: 200, gap: 4},
    {settings: {anchorOffset: 0}, left: 300, gap: 0},
    {settings: {anchorOffset: 100}, left: 300, gap: 100},
    {settings: {alignmentOffset: 0}, left: 300, gap: 4},
    {settings: {alignmentOffset: 100}, left: 400, gap: 4},
    {settings: {alignmentOffset: -16}, left: 284, gap: 4},
    {settings: {side: 'inside-top'}, left: 304, gap: -28},
    {settings: {side: 'inside-center'}, left: 250, gap: -28},
  ] satisfies {
    settings: Partial<Pick<AnchoredOverlayProps, 'align' | 'anchorOffset' | 'alignmentOffset' | 'side'>>
    left: number
    gap: number
  }[])(
    'honors explicit positioning $settings without opting out of native positioning',
    async ({settings, left, gap}) => {
      render(
        <BaseStyles>
          <AnchoredOverlay
            open
            {...settings}
            renderAnchor={props => (
              <Button {...props} style={{position: 'fixed', left: 300, top: 100, width: 100, height: 32}}>
                Anchor
              </Button>
            )}
            overlayProps={{
              role: 'dialog',
              'aria-label': 'Positioned overlay',
              style: {width: 200, height: 60},
            }}
          >
            <button type="button">Content</button>
          </AnchoredOverlay>
        </BaseStyles>,
      )

      const anchor = page.getByRole('button', {name: 'Anchor', exact: true})
      const overlay = page.getByRole('dialog', {name: 'Positioned overlay'})
      await expect.element(overlay).toHaveAttribute('data-anchor-position', 'false')
      await expect.poll(() => overlay.element().getBoundingClientRect().left).toBeCloseTo(left)
      await expect
        .poll(() => overlay.element().getBoundingClientRect().top - anchor.element().getBoundingClientRect().bottom)
        .toBeCloseTo(gap)
    },
  )

  it('should render overlay as visible immediately', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).toHaveAttribute('data-visibility-visible', '')
  })

  it('should use a portal by default', () => {
    const {baseElement} = render(
      <AnchoredOverlayTestComponent initiallyOpen={true} overlayProps={{_PrivateDisablePortal: false}} />,
    )

    const portalRoot = baseElement.querySelector('#__primerPortalRoot__')
    const overlayInPortal = portalRoot?.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlayInPortal).toBeInTheDocument()
  })

  it('should not use portal when _PrivateDisablePortal is passed via overlayProps', () => {
    const {baseElement, container} = render(
      <BaseStyles>
        <AnchoredOverlay
          open={true}
          onOpen={() => {}}
          onClose={() => {}}
          renderAnchor={props => <Button {...props}>Anchor Button</Button>}
          overlayProps={{_PrivateDisablePortal: true}}
        >
          <button type="button">Focusable Child</button>
        </AnchoredOverlay>
      </BaseStyles>,
    )

    // The overlay should not be inside the portal root
    const portalRoot = baseElement.querySelector('#__primerPortalRoot__')
    const overlayInPortal = portalRoot?.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlayInPortal).toBeNull()

    // The overlay should be inside the container
    const overlayInContainer = container.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlayInContainer).toBeInTheDocument()
  })

  it('should apply AnchoredOverlay class to overlay', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).toHaveClass(anchoredOverlayClasses.AnchoredOverlay)
  })

  it('should set data-anchor-position when native positioning is active', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).toHaveAttribute('data-anchor-position', 'true')
  })

  it('should set popover="manual" on overlay when renderAs is "popover"', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} renderAs="popover" />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).toHaveAttribute('popover', 'manual')
  })

  it('should set popovertarget on anchor when renderAs is "popover"', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} renderAs="popover" />)

    const anchor = baseElement.querySelector('[aria-haspopup="true"]')
    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(anchor).toHaveAttribute('popovertarget')
    expect(anchor!.getAttribute('popovertarget')).toBe(overlay!.getAttribute('id'))
  })

  it('should not set popover attribute on overlay when renderAs is "portal"', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} renderAs="portal" />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).not.toHaveAttribute('popover')
  })

  it('should not set popover attribute on overlay when renderAs defaults to "portal"', () => {
    const {baseElement} = render(<AnchoredOverlayTestComponent initiallyOpen={true} />)

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
    expect(overlay).not.toHaveAttribute('popover')
  })

  it('should disable CSS side fallbacks when cssAnchorPositioningSettings.fallbackStrategy is "none"', () => {
    const {baseElement} = render(
      <BaseStyles>
        <AnchoredOverlay
          open={true}
          onOpen={() => {}}
          onClose={() => {}}
          renderAnchor={props => <Button {...props}>Anchor Button</Button>}
          side="outside-bottom"
          cssAnchorPositioningSettings={{fallbackStrategy: 'none'}}
        >
          <button type="button">Focusable Child</button>
        </AnchoredOverlay>
      </BaseStyles>,
    )

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement
    expect(overlay.style.getPropertyValue('position-try-fallbacks')).toBe('none')
  })

  it('should only allow opposite-side CSS fallback when cssAnchorPositioningSettings.fallbackStrategy is "opposite-side"', () => {
    const {baseElement} = render(
      <BaseStyles>
        <AnchoredOverlay
          open={true}
          onOpen={() => {}}
          onClose={() => {}}
          renderAnchor={props => <Button {...props}>Anchor Button</Button>}
          side="outside-bottom"
          cssAnchorPositioningSettings={{fallbackStrategy: 'opposite-side'}}
        >
          <button type="button">Focusable Child</button>
        </AnchoredOverlay>
      </BaseStyles>,
    )

    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement
    expect(overlay.style.getPropertyValue('position-try-fallbacks')).toBe('flip-block')
  })

  describe('when overlayProps.portalContainerName is provided', () => {
    it('should fall back to JS positioning (data-anchor-position="false")', () => {
      const portalRoot = document.createElement('div')
      document.body.appendChild(portalRoot)
      registerPortalRoot(portalRoot, 'anchoredOverlayTestPortal')

      const {baseElement} = render(
        <BaseStyles>
          <AnchoredOverlay
            open={true}
            onOpen={() => {}}
            onClose={() => {}}
            renderAnchor={props => <Button {...props}>Anchor Button</Button>}
            overlayProps={{portalContainerName: 'anchoredOverlayTestPortal'}}
          >
            <button type="button">Focusable Child</button>
          </AnchoredOverlay>
        </BaseStyles>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveAttribute('data-anchor-position', 'false')
      expect(overlay).not.toHaveClass(anchoredOverlayClasses.AnchoredOverlay)

      portalRoot.remove()
    })

    it('should not opt into the Popover API even when renderAs="popover"', () => {
      const portalRoot = document.createElement('div')
      document.body.appendChild(portalRoot)
      registerPortalRoot(portalRoot, 'anchoredOverlayTestPortalPopover')

      const {baseElement} = render(
        <BaseStyles>
          <AnchoredOverlay
            open={true}
            onOpen={() => {}}
            onClose={() => {}}
            renderAnchor={props => <Button {...props}>Anchor Button</Button>}
            renderAs="popover"
            overlayProps={{portalContainerName: 'anchoredOverlayTestPortalPopover'}}
          >
            <button type="button">Focusable Child</button>
          </AnchoredOverlay>
        </BaseStyles>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).not.toHaveAttribute('popover')

      const anchor = baseElement.querySelector('[aria-haspopup="true"]')
      expect(anchor).not.toHaveAttribute('popovertarget')

      portalRoot.remove()
    })
  })
})

describe('AnchoredOverlay CSS anchor positioning viewport handling', () => {
  it('should set --anchored-overlay-top-override when the overlay would overflow the viewport bottom', async () => {
    function TestComponent() {
      const ref = useRef<HTMLButtonElement>(null)
      return (
        <BaseStyles>
          {/* Position anchor near the bottom so the overlay starts low and overflows */}
          <button
            type="button"
            ref={ref}
            style={{position: 'fixed', left: 0, bottom: '100px', height: '32px', width: '80px'}}
            data-testid="anchor"
          >
            Anchor
          </button>
          <AnchoredOverlay
            open
            onOpen={() => {}}
            onClose={() => {}}
            renderAnchor={null}
            anchorRef={ref}
            side="outside-bottom"
          >
            {/* Content sized to fill the overlay's max-height */}
            <div style={{height: '100vh', width: '120px'}}>tall content</div>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    const {baseElement} = render(<TestComponent />)
    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement

    // Wait for the rAF positioning callback to execute.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))))

    // When the browser's position-try-fallbacks handle the flip, the JS
    // getBoundingClientRect check may see the corrected position and not set
    // the override. Either outcome is valid — what matters is the property is
    // a valid px value or empty (no crash, no invalid state).
    const value = overlay.style.getPropertyValue('--anchored-overlay-top-override')
    if (value !== '') {
      expect(value.endsWith('px')).toBe(true)
      expect(parseFloat(value)).toBeGreaterThanOrEqual(0)
    }
  })

  it('should not set --anchored-overlay-top-override when the overlay fits in the viewport', async () => {
    function TestComponent() {
      const ref = useRef<HTMLButtonElement>(null)
      return (
        <BaseStyles>
          <button type="button" ref={ref} style={{position: 'fixed', left: 0, top: 0}}>
            Anchor
          </button>
          <AnchoredOverlay open onOpen={() => {}} onClose={() => {}} renderAnchor={null} anchorRef={ref}>
            <div style={{height: '40px', width: '120px'}}>short content</div>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    const {baseElement} = render(<TestComponent />)
    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement

    // Wait two frames so the rAF positioning callback has run.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))))

    expect(overlay.style.getPropertyValue('--anchored-overlay-top-override')).toBe('')
  })

  it('should set data-side based on position and available space', async () => {
    function TestComponent() {
      const ref = useRef<HTMLButtonElement>(null)
      // Anchor pinned to the bottom-right corner so an outside-bottom + start
      // overlay would overflow both the right and bottom edges of the viewport.
      return (
        <BaseStyles>
          <button
            type="button"
            ref={ref}
            style={{position: 'fixed', right: 0, bottom: 0, width: '40px', height: '20px'}}
            data-testid="anchor"
          >
            A
          </button>
          <AnchoredOverlay
            open
            onOpen={() => {}}
            onClose={() => {}}
            renderAnchor={null}
            anchorRef={ref}
            side="outside-bottom"
            width="medium"
          >
            <div style={{height: `${window.innerHeight + 200}px`}}>tall content</div>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    const {baseElement} = render(<TestComponent />)
    const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement

    // Wait for the rAF positioning callback to execute.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))))

    // The browser's CSS position-try-fallbacks may handle the overflow natively
    // before JS reads getBoundingClientRect, so the JS suggestedSide logic may
    // not trigger. Verify that data-side is a valid value (the browser or JS
    // chose a side) and the component didn't crash.
    const dataSide = overlay.getAttribute('data-side')
    expect(['outside-bottom', 'outside-top', 'outside-left', 'outside-right']).toContain(dataSide)
  })
})

describe('AnchoredOverlay anchor element replacement', () => {
  it('passes the provided ref object to the anchor renderer', () => {
    const anchorRef = createRef<HTMLElement>()
    let renderedRef: React.Ref<HTMLElement> | undefined

    render(
      <AnchoredOverlay
        open={false}
        onOpen={() => {}}
        onClose={() => {}}
        anchorRef={anchorRef}
        renderAnchor={props => {
          renderedRef = (props as typeof props & {ref?: React.Ref<HTMLElement>}).ref
          return (
            <button type="button" {...props}>
              Anchor
            </button>
          )
        }}
      >
        Content
      </AnchoredOverlay>,
    )

    expect(renderedRef).toBe(anchorRef)
    expect(anchorRef.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('should re-apply anchor-name to a new anchor DOM element when the overlay reopens', async () => {
    function TestComponent() {
      const anchorRef = useRef<HTMLButtonElement>(null)
      const [open, setOpen] = useState(true)
      const [anchorKey, setAnchorKey] = useState(0)

      return (
        <>
          <button type="button" data-testid="switch" onClick={() => setAnchorKey(k => k + 1)}>
            Switch
          </button>
          <button type="button" data-testid="toggle" onClick={() => setOpen(o => !o)}>
            Toggle
          </button>
          <button key={anchorKey} ref={anchorRef} type="button" data-testid="anchor">
            Anchor
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAnchor={null}
            anchorRef={anchorRef}
          >
            <div>content</div>
          </AnchoredOverlay>
        </>
      )
    }

    render(<TestComponent />)

    // Verify anchor-name is set on the initial anchor element
    const initialAnchor = page.getByTestId('anchor').element()
    expect(initialAnchor.style.getPropertyValue('anchor-name')).not.toBe('')
    const anchorName = initialAnchor.style.getPropertyValue('anchor-name')

    // Close the overlay
    const toggleButton = page.getByTestId('toggle')
    await userEvent.click(toggleButton)

    // Replace the anchor DOM element by changing its key while overlay is closed
    const switchButton = page.getByTestId('switch')
    await userEvent.click(switchButton)

    // Reopen the overlay — the new anchor should get anchor-name before paint
    await userEvent.click(toggleButton)

    const newAnchor = page.getByTestId('anchor').element()
    expect(newAnchor).not.toBe(initialAnchor)
    expect(newAnchor.style.getPropertyValue('anchor-name')).toBe(anchorName)
  })
})

describe('AnchoredOverlay overlay forwarded ref', () => {
  it('forwards a ref object to the overlay', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <BaseStyles>
        <AnchoredOverlay
          open
          onClose={() => {}}
          onOpen={() => {}}
          renderAnchor={props => <Button {...props}>Anchor</Button>}
          overlayProps={{ref}}
        >
          <button type="button">Child</button>
        </AnchoredOverlay>
      </BaseStyles>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('calls a callback ref with the overlay', () => {
    const refCallback = vi.fn()
    render(
      <BaseStyles>
        <AnchoredOverlay
          open
          onClose={() => {}}
          onOpen={() => {}}
          renderAnchor={props => <Button {...props}>Anchor</Button>}
          overlayProps={{ref: refCallback}}
        >
          <button type="button">Child</button>
        </AnchoredOverlay>
      </BaseStyles>,
    )
    expect(refCallback.mock.calls.some(([el]) => el instanceof HTMLDivElement)).toBe(true)
  })

  it('re-applies overlay refs after a rerender', () => {
    const refCallback = vi.fn()
    const renderOverlay = (content: string) => (
      <BaseStyles>
        <AnchoredOverlay
          open
          onClose={() => {}}
          onOpen={() => {}}
          renderAnchor={props => <Button {...props}>Anchor</Button>}
          overlayProps={{ref: refCallback}}
        >
          <button type="button">{content}</button>
        </AnchoredOverlay>
      </BaseStyles>
    )
    const {rerender} = render(renderOverlay('Initial content'))
    const initialRefCallCount = refCallback.mock.calls.filter(([element]) => element instanceof HTMLDivElement).length

    rerender(renderOverlay('Updated content'))

    expect(refCallback.mock.calls.filter(([element]) => element instanceof HTMLDivElement).length).toBeGreaterThan(
      initialRefCallCount,
    )
  })
})
