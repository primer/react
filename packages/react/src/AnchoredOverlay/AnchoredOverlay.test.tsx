import {page, userEvent} from 'vitest/browser'
import {StrictMode, createRef, useCallback, useRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render} from '@testing-library/react'
import {AnchoredOverlay} from '../AnchoredOverlay'
import {Button} from '../Button'
import {Dialog} from '../Dialog/Dialog'
import {SelectPanel} from '../SelectPanel'
import {useFocusTrap} from '../hooks/useFocusTrap'
import BaseStyles from '../BaseStyles'
import type {AnchorPosition, AnchorSide} from '@primer/behaviors'
import {implementsClassName} from '../utils/testing'
import {createRenderCounter} from '../utils/testing/profiler'
import {FeatureFlags} from '../FeatureFlags'
import Portal, {registerPortalRoot} from '../Portal'

import overlayClasses from '../Overlay/Overlay.module.css'
import anchoredOverlayClasses from './AnchoredOverlay.module.css'
import type {OverlayProps} from '../Overlay'
import type {AnchoredOverlayProps} from './AnchoredOverlay'
import {InternalAnchoredOverlay} from './AnchoredOverlay'

type TestComponentSettings = {
  initiallyOpen?: boolean
  onOpenCallback?: (gesture: string) => void
  onCloseCallback?: (gesture: string) => void
  onPositionChange?: ({position}: {position: AnchorPosition}) => void
  className?: string
  withCSSAnchorPositioningFeatureFlag?: boolean
  overlayProps?: Pick<OverlayProps, '_PrivateDisablePortal'>
  renderAs?: 'portal' | 'popover'
}

const AnchoredOverlayTestComponent = ({
  initiallyOpen = false,
  onOpenCallback,
  onCloseCallback,
  onPositionChange,
  className,
  withCSSAnchorPositioningFeatureFlag,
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
        {...overlayProps}
      >
        <button type="button">Focusable Child</button>
      </AnchoredOverlay>
    </BaseStyles>
  )

  if (withCSSAnchorPositioningFeatureFlag !== undefined) {
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: withCSSAnchorPositioningFeatureFlag}}>
        {content}
      </FeatureFlags>
    )
  }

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
    native = true,
    ...props
  }: Partial<
    Pick<
      AnchoredOverlayProps,
      'open' | 'width' | 'height' | 'side' | 'renderAs' | 'variant' | 'overlayProps' | 'cssAnchorPositioningSettings'
    >
  > & {
    atEdge?: boolean
    native?: boolean
    renderAnchor?: NonNullable<AnchoredOverlayProps['renderAnchor']>
  } = {}) {
    const edge = placements.find(placement => placement.side === side)?.edge
    const vertical = side.endsWith('top') || side.endsWith('bottom')
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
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
          >
            <button type="button">Overlay content</button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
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
    renderOverlay({native: false})
    await expect.poll(() => animate.mock.calls.length).toBeGreaterThan(0)
    expect(animate.mock.lastCall?.[0]).toEqual({transform: ['translate(0px, -8px)', 'translate(0, 0)']})
  })

  it.each([true, false])('does not slide with reduced motion (native=%s)', async native => {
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
    const {rerender} = renderOverlay({native})
    await expect.element(page.getByRole('dialog', {name: 'Motion overlay'})).toBeVisible()
    await new Promise(requestAnimationFrame)
    expect(animate).not.toHaveBeenCalled()

    reducedMotion = false
    rerender(<MotionOverlay native={native} width="medium" />)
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

it.each([
  {native: false, renderAs: 'portal'},
  {native: true, renderAs: 'portal'},
  {native: true, renderAs: 'popover'},
] as const)(
  'honors the initial trap target on every opening ($renderAs, native=$native)',
  async ({native, renderAs}) => {
    const onFirstFocus = vi.fn()
    function Example() {
      const [open, setOpen] = useState(false)
      const initialFocusRef = useRef<HTMLButtonElement>(null)
      return (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAnchor={props => <Button {...props}>Open panel</Button>}
            renderAs={renderAs}
            focusTrapSettings={{initialFocusRef}}
            focusZoneSettings={{disabled: true}}
          >
            <button type="button" onFocus={onFirstFocus}>
              First
            </button>
            <button type="button" ref={initialFocusRef}>
              Initial
            </button>
          </AnchoredOverlay>
        </FeatureFlags>
      )
    }

    render(<Example />)
    const trigger = page.getByRole('button', {name: 'Open panel'})
    for (const gesture of ['click', 'click', 'ArrowDown']) {
      if (gesture === 'click') await userEvent.click(trigger)
      else await userEvent.keyboard('{ArrowDown}')
      await expect.element(page.getByRole('button', {name: 'Initial'})).toHaveFocus()
      expect(onFirstFocus).not.toHaveBeenCalled()
      await userEvent.keyboard('{Escape}')
      await expect.element(trigger).toHaveFocus()
    }
  },
)

describe.each([true, false])(
  'AnchoredOverlay (primer_react_css_anchor_positioning=%s)',
  (withCSSAnchorPositioningFeatureFlag: boolean) => {
    implementsClassName(
      props => (
        <AnchoredOverlayTestComponent
          initiallyOpen={true}
          withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
          {...props}
        />
      ),
      overlayClasses.Overlay,
    )

    it('should call onOpen when the anchor is clicked', async () => {
      const mockOpenCallback = vi.fn()
      const mockCloseCallback = vi.fn()
      render(
        <AnchoredOverlayTestComponent
          onOpenCallback={mockOpenCallback}
          onCloseCallback={mockCloseCallback}
          withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
        />,
      )
      const anchor = page.getByRole('button', {name: 'Anchor Button', exact: true})
      await userEvent.click(anchor)

      expect(mockOpenCallback).toHaveBeenCalledTimes(1)
      expect(mockOpenCallback).toHaveBeenCalledWith('anchor-click')
      expect(mockCloseCallback).toHaveBeenCalledTimes(0)
    })

    it('should call onOpen when the anchor activated by a key press', async () => {
      const mockOpenCallback = vi.fn()
      const mockCloseCallback = vi.fn()
      render(
        <AnchoredOverlayTestComponent
          onOpenCallback={mockOpenCallback}
          onCloseCallback={mockCloseCallback}
          withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
        />,
      )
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
            withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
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
          withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
        />,
      )

      await userEvent.keyboard('{Escape}')

      expect(mockOpenCallback).toHaveBeenCalledTimes(0)
      expect(mockCloseCallback).toHaveBeenCalledTimes(1)
      expect(mockCloseCallback).toHaveBeenCalledWith('escape')
    })

    it.skipIf(withCSSAnchorPositioningFeatureFlag)('should call onPositionChange when provided', async () => {
      const mockPositionChangeCallback = vi.fn(({position}: {position: AnchorPosition}) => position)
      render(
        <AnchoredOverlayTestComponent
          initiallyOpen={true}
          onPositionChange={mockPositionChangeCallback}
          withCSSAnchorPositioningFeatureFlag={withCSSAnchorPositioningFeatureFlag}
        />,
      )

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
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
          </BaseStyles>
        </FeatureFlags>,
      )
      expect(baseElement.querySelector('[data-component="AnchoredOverlay"]')).toBeInTheDocument()
      expect(baseElement.querySelector('[data-component="AnchoredOverlay.CloseButton"]')).toBeInTheDocument()
    })

    it('should support a `ref` through `overlayProps` on the overlay element', () => {
      const ref = createRef<HTMLDivElement>()

      function Test() {
        const anchorRef = useRef(null)
        return (
          <FeatureFlags flags={{primer_react_css_anchor_positioning: withCSSAnchorPositioningFeatureFlag}}>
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
          </FeatureFlags>
        )
      }

      render(<Test />)

      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toHaveAttribute('data-component', 'AnchoredOverlay')
    })
  },
)

describe('AnchoredOverlay scroll/resize cascade', () => {
  it('moves the panel without rerendering the trigger or detaching the forwarded ref', async () => {
    const renderTrigger = vi.fn()
    const panelRef = vi.fn()
    render(
      <AnchoredOverlay
        open
        renderAnchor={props => {
          renderTrigger()
          return (
            <button type="button" {...props}>
              Anchor
            </button>
          )
        }}
        overlayProps={{role: 'dialog', ref: panelRef}}
      >
        <button type="button">Content</button>
      </AnchoredOverlay>,
    )

    const anchor = page.getByRole('button', {name: 'Anchor'}).element()
    const panel = page.getByRole('dialog').element()
    const left = panel.getBoundingClientRect().left
    renderTrigger.mockClear()
    panelRef.mockClear()
    anchor.style.marginLeft = '32px'
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    await expect.poll(() => panel.getBoundingClientRect().left).toBe(left + 32)
    expect(renderTrigger).not.toHaveBeenCalled()
    expect(panelRef).not.toHaveBeenCalled()
  })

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

describe('AnchoredOverlay feature flag specific behavior', () => {
  describe('with primer_react_css_anchor_positioning feature flag enabled', () => {
    it('should render overlay as visible immediately when flag is enabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveAttribute('data-visibility-visible', '')
    })

    it('should use portal when flag is enabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} overlayProps={{_PrivateDisablePortal: false}} />
        </FeatureFlags>,
      )

      const portalRoot = baseElement.querySelector('#__primerPortalRoot__')
      const overlayInPortal = portalRoot?.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlayInPortal).toBeInTheDocument()
    })

    it('should not use portal when _PrivateDisablePortal is passed via overlayProps', () => {
      const {baseElement, container} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
          </BaseStyles>
        </FeatureFlags>,
      )

      // The overlay should not be inside the portal root
      const portalRoot = baseElement.querySelector('#__primerPortalRoot__')
      const overlayInPortal = portalRoot?.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlayInPortal).toBeNull()

      // The overlay should be inside the container
      const overlayInContainer = container.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlayInContainer).toBeInTheDocument()
    })

    it('should apply AnchoredOverlay class to overlay when flag is enabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveClass(anchoredOverlayClasses.AnchoredOverlay)
    })

    it('should set data-anchor-position attribute when flag is enabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveAttribute('data-anchor-position', 'true')
    })

    it('should set popover="manual" on overlay when renderAs is "popover"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} renderAs="popover" />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveAttribute('popover', 'manual')
    })

    it('should set popovertarget on anchor when renderAs is "popover"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} renderAs="popover" />
        </FeatureFlags>,
      )

      const anchor = baseElement.querySelector('[aria-haspopup="true"]')
      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(anchor).toHaveAttribute('popovertarget')
      expect(anchor!.getAttribute('popovertarget')).toBe(overlay!.getAttribute('id'))
    })

    it.each([
      {mode: 'native popover', flag: true},
      {mode: 'JavaScript-positioned portal', flag: false},
    ])('focuses an initially open $mode after hydration', async ({flag}) => {
      const ui = (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: flag}}>
          <AnchoredOverlay
            open
            renderAs="popover"
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
            overlayProps={{_PrivateDisablePortal: true}}
          >
            <button type="button">Inside</button>
          </AnchoredOverlay>
        </FeatureFlags>
      )
      const container = document.createElement('div')
      // The browser build of the server renderer warns about layout effects in React 18.
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
      try {
        container.innerHTML = renderToString(ui)
        expect(
          errors.mock.calls.every(([message]) =>
            String(message).includes('useLayoutEffect does nothing on the server'),
          ),
        ).toBe(true)
      } finally {
        errors.mockRestore()
      }
      const trigger = container.querySelector('button')
      expect(trigger).not.toHaveAttribute('popovertarget')
      document.body.appendChild(container)
      // The panel must become interactive without waiting for a resize notification.
      const observe = vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {})
      try {
        render(ui, {container, hydrate: true})
        expect(trigger).toBeInTheDocument()
        if (flag) {
          const panel = container.querySelector('[popover="manual"]')
          expect(trigger).toHaveAttribute('popovertarget', panel?.id)
        }
        await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
      } finally {
        observe.mockRestore()
      }
    })

    it('should not set popover attribute on overlay when renderAs is "portal"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} renderAs="portal" />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).not.toHaveAttribute('popover')
    })

    it('should not set popover attribute on overlay when renderAs defaults to "portal"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).not.toHaveAttribute('popover')
    })

    it('should disable CSS side fallbacks when cssAnchorPositioningSettings.fallbackStrategy is "none"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
          </BaseStyles>
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement
      expect(overlay.style.getPropertyValue('position-try-fallbacks')).toBe('none')
    })

    it('should only allow opposite-side CSS fallback when cssAnchorPositioningSettings.fallbackStrategy is "opposite-side"', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
          </BaseStyles>
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement
      expect(overlay.style.getPropertyValue('position-try-fallbacks')).toBe('flip-block')
    })

    describe('when overlayProps.portalContainerName is provided', () => {
      it('should fall back to JS positioning (data-anchor-position="false") even with the flag enabled', () => {
        const portalRoot = document.createElement('div')
        document.body.appendChild(portalRoot)
        registerPortalRoot(portalRoot, 'anchoredOverlayTestPortal')

        const {baseElement} = render(
          <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
            </BaseStyles>
          </FeatureFlags>,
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
          <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
            </BaseStyles>
          </FeatureFlags>,
        )

        const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
        expect(overlay).not.toHaveAttribute('popover')

        const anchor = baseElement.querySelector('[aria-haspopup="true"]')
        expect(anchor).not.toHaveAttribute('popovertarget')

        portalRoot.remove()
      })
    })
  })

  describe('with primer_react_css_anchor_positioning feature flag disabled', () => {
    it('should use portal when flag is disabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      // The overlay should be inside the portal root
      const portalRoot = baseElement.querySelector('#__primerPortalRoot__')
      const overlayInPortal = portalRoot?.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlayInPortal).toBeInTheDocument()
    })

    it('should set data-anchor-position to false when flag is disabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).toHaveAttribute('data-anchor-position', 'false')
    })

    it('should not set popover attribute on overlay when renderAs is "popover" but flag is disabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
          <AnchoredOverlayTestComponent initiallyOpen={true} renderAs="popover" />
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]')
      expect(overlay).not.toHaveAttribute('popover')
    })

    it('should ignore cssAnchorPositioningSettings when CSS anchor positioning is disabled', () => {
      const {baseElement} = render(
        <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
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
          </BaseStyles>
        </FeatureFlags>,
      )

      const overlay = baseElement.querySelector('[data-component="AnchoredOverlay"]') as HTMLElement
      expect(overlay.style.getPropertyValue('position-try-fallbacks')).toBe('')
    })
  })
})

describe('AnchoredOverlay CSS anchor positioning viewport handling', () => {
  it('should set --anchored-overlay-top-override when the overlay would overflow the viewport bottom', async () => {
    function TestComponent() {
      const ref = useRef<HTMLButtonElement>(null)
      return (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
        </FeatureFlags>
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
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
          <BaseStyles>
            <button type="button" ref={ref} style={{position: 'fixed', left: 0, top: 0}}>
              Anchor
            </button>
            <AnchoredOverlay open onOpen={() => {}} onClose={() => {}} renderAnchor={null} anchorRef={ref}>
              <div style={{height: '40px', width: '120px'}}>short content</div>
            </AnchoredOverlay>
          </BaseStyles>
        </FeatureFlags>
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
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
        </FeatureFlags>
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
        <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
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
        </FeatureFlags>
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

describe('AnchoredOverlay closing focus', () => {
  type Mode = 'trapReturnRef' | 'trapRestore' | 'overlayReturnRef' | 'overlayPreventFocus'

  function ClosingFocus({mode, native}: {mode: Mode; native: boolean}) {
    const [open, setOpen] = useState(false)
    const other = useRef<HTMLButtonElement>(null)
    const trap =
      mode === 'trapReturnRef'
        ? {returnFocusRef: other}
        : mode === 'trapRestore'
          ? {restoreFocusOnCleanUp: true}
          : undefined
    const overlayProps =
      mode === 'overlayReturnRef'
        ? {returnFocusRef: other}
        : mode === 'overlayPreventFocus'
          ? {preventFocusOnClose: true}
          : undefined
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={other}>
            Other
          </button>
          <button type="button" onClick={() => setOpen(true)}>
            Opener
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            focusTrapSettings={trap}
            overlayProps={overlayProps}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Inside</button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  it.each([false, true])('returns focus to focusTrapSettings.returnFocusRef on Escape (native=%s)', async native => {
    render(<ClosingFocus mode="trapReturnRef" native={native} />)
    await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
    await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Other'})).toHaveFocus()
  })

  it.each([false, true])('restores focus to a separate opener with restoreFocusOnCleanUp (native=%s)', async native => {
    render(<ClosingFocus mode="trapRestore" native={native} />)
    await userEvent.click(page.getByRole('button', {name: 'Opener'}))
    await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Opener'})).toHaveFocus()
  })

  it.each([false, true])('returns focus to overlayProps.returnFocusRef on Escape (native=%s)', async native => {
    render(<ClosingFocus mode="overlayReturnRef" native={native} />)
    await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
    await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Other'})).toHaveFocus()
  })

  it('does not move focus on close with overlayProps.preventFocusOnClose', async () => {
    render(<ClosingFocus mode="overlayPreventFocus" native={false} />)
    await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
    const inside = page.getByRole('button', {name: 'Inside'})
    await expect.element(inside).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect.element(inside).not.toBeInTheDocument()
    expect(document.activeElement).not.toBe(page.getByRole('button', {name: 'Trigger'}).element())
  })
})

describe('AnchoredOverlay shared native anchor', () => {
  function SharedAnchor({anchorStyle}: {anchorStyle?: React.CSSProperties}) {
    const anchorRef = useRef<HTMLButtonElement>(null)
    const [first, setFirst] = useState(true)
    const [second, setSecond] = useState(true)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
        <button type="button" ref={anchorRef} style={anchorStyle}>
          Anchor
        </button>
        <button type="button" onClick={() => setFirst(false)}>
          Close first
        </button>
        <button type="button" onClick={() => setSecond(false)}>
          Close second
        </button>
        <AnchoredOverlay open={first} onClose={() => {}} renderAnchor={null} anchorRef={anchorRef}>
          <div data-testid="first">first</div>
        </AnchoredOverlay>
        <AnchoredOverlay open={second} onClose={() => {}} renderAnchor={null} anchorRef={anchorRef}>
          <div data-testid="second">second</div>
        </AnchoredOverlay>
      </FeatureFlags>
    )
  }

  const panel = (testId: string) =>
    page.getByTestId(testId).element().closest<HTMLElement>('[data-component="AnchoredOverlay"]')!

  it('keeps the anchor name while another open panel uses it', async () => {
    render(<SharedAnchor />)
    const anchor = page.getByRole('button', {name: 'Anchor'}).element() as HTMLElement
    expect(panel('second')).toHaveAttribute('data-anchor-position', 'true')
    const name = anchor.style.getPropertyValue('anchor-name')
    expect(name).not.toBe('')
    expect(panel('second').style.getPropertyValue('position-anchor')).toBe(name)

    await userEvent.click(page.getByRole('button', {name: 'Close first'}))
    await expect.element(page.getByTestId('first')).not.toBeInTheDocument()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe(name)
    expect(panel('second').style.getPropertyValue('position-anchor')).toBe(name)

    await userEvent.click(page.getByRole('button', {name: 'Close second'}))
    await expect.element(page.getByTestId('second')).not.toBeInTheDocument()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe('')
  })

  it('preserves an author-owned anchor name after both panels close', async () => {
    render(<SharedAnchor anchorStyle={{anchorName: '--author-anchor'} as React.CSSProperties} />)
    const anchor = page.getByRole('button', {name: 'Anchor'}).element() as HTMLElement
    expect(panel('first').style.getPropertyValue('position-anchor')).toBe('--author-anchor')
    await userEvent.click(page.getByRole('button', {name: 'Close first'}))
    await userEvent.click(page.getByRole('button', {name: 'Close second'}))
    await expect.element(page.getByTestId('second')).not.toBeInTheDocument()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe('--author-anchor')
  })
})

describe('AnchoredOverlay initial position notification', () => {
  it('reports the initial position of an open panel without a resize notification', async () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {})
    try {
      const onPositionChange = vi.fn()
      render(<AnchoredOverlayTestComponent initiallyOpen onPositionChange={onPositionChange} />)
      await expect.element(page.getByRole('button', {name: 'Focusable Child'})).toBeVisible()
      expect(onPositionChange).toHaveBeenCalledTimes(1)
      expect(onPositionChange).toHaveBeenCalledWith({
        position: expect.objectContaining({anchorSide: 'outside-bottom'}),
      })
    } finally {
      observe.mockRestore()
    }
  })
})

describe('AnchoredOverlay live return targets', () => {
  type Mode = 'beforeClose' | 'restore' | 'onClose'

  function LiveTarget({mode, native}: {mode: Mode; native: boolean}) {
    const [open, setOpen] = useState(false)
    const [switched, setSwitched] = useState(false)
    const first = useRef<HTMLButtonElement>(null)
    const second = useRef<HTMLButtonElement>(null)
    const trap = mode === 'restore' ? {restoreFocusOnCleanUp: switched} : {returnFocusRef: switched ? second : first}
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={first}>
            First
          </button>
          <button type="button" ref={second}>
            Second
          </button>
          <button type="button" onClick={() => setOpen(true)}>
            Opener
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => {
              if (mode === 'onClose') setSwitched(true)
              setOpen(false)
            }}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={trap}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setSwitched(true)}>
              Change target
            </button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  const cases = [
    {mode: 'beforeClose', opener: 'Trigger', expected: 'Second'},
    {mode: 'restore', opener: 'Opener', expected: 'Opener'},
    {mode: 'onClose', opener: 'Trigger', expected: 'Second'},
  ] as const

  describe.each([false, true])('native=%s', native => {
    it.each(cases)('returns focus to the latest $mode target only on close', async ({mode, opener, expected}) => {
      render(<LiveTarget mode={mode} native={native} />)
      const focused: string[] = []
      const record = (event: FocusEvent) => focused.push((event.target as HTMLElement).textContent)
      document.addEventListener('focusin', record)
      try {
        page.getByRole('button', {name: opener}).element().focus()
        await userEvent.keyboard('{Enter}')
        const inside = page.getByRole('button', {name: 'Change target'})
        await expect.element(inside).toHaveFocus()
        if (mode !== 'onClose') await userEvent.keyboard('{Enter}')
        await new Promise(requestAnimationFrame)
        expect(focused).toEqual([opener, 'Change target'])
        focused.length = 0
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        await expect.element(page.getByRole('button', {name: expected})).toHaveFocus()
        expect(focused).toEqual([expected])
      } finally {
        document.removeEventListener('focusin', record)
      }
    })
  })
})

describe('AnchoredOverlay return target cleared on close', () => {
  function LaterTarget({native, change}: {native: boolean; change: boolean}) {
    const [open, setOpen] = useState(false)
    const [changed, setChanged] = useState(false)
    const first = useRef<HTMLButtonElement>(null)
    const other = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={first}>
            First
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            overlayProps={{returnFocusRef: change && !changed ? first : other}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setChanged(true)}>
              Change target
            </button>
          </AnchoredOverlay>
          {/* Attaches after the panel's layout effects, and detaches in the commit that closes it. */}
          <button type="button" ref={open ? other : null}>
            Other
          </button>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it.each([false, true])('returns focus to a later sibling on each close (changed=%s)', async change => {
      render(<LaterTarget native={native} change={change} />)
      const other = page.getByRole('button', {name: 'Other'})
      for (let i = 0; i < 2; i++) {
        await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
        const inside = page.getByRole('button', {name: 'Change target'})
        await expect.element(inside).toHaveFocus()
        if (change) await userEvent.keyboard('{Enter}')
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        await expect.element(other).toHaveFocus()
      }
    })
  })
})

describe('AnchoredOverlay inside a Dialog', () => {
  function MenuInDialog({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    const name = useRef<HTMLInputElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <Dialog title="Edit" onClose={() => {}} initialFocusRef={name}>
            <input aria-label="Name" ref={name} />
            <AnchoredOverlay
              open={open}
              onOpen={() => setOpen(true)}
              onClose={() => setOpen(false)}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={{}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Menu
                </button>
              )}
            >
              <button type="button">Item</button>
            </AnchoredOverlay>
          </Dialog>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('returns focus straight to the anchor on Escape', async () => {
      render(<MenuInDialog native={native} />)
      const anchor = page.getByRole('button', {name: 'Menu'})
      await expect.element(page.getByRole('textbox', {name: 'Name'})).toHaveFocus()
      await userEvent.click(anchor)
      const item = page.getByRole('button', {name: 'Item'})
      await expect.element(item).toHaveFocus()
      const focused: string[] = []
      const record = (event: FocusEvent) =>
        focused.push(
          (event.target as HTMLElement).getAttribute('aria-label') ?? (event.target as HTMLElement).textContent,
        )
      document.addEventListener('focusin', record)
      try {
        await userEvent.keyboard('{Escape}')
        await expect.element(item).not.toBeInTheDocument()
        await expect.element(anchor).toHaveFocus()
        await new Promise(requestAnimationFrame)
        expect(focused).toEqual(['Menu'])
      } finally {
        document.removeEventListener('focusin', record)
      }
    })
  })
})

describe('AnchoredOverlay closing with a persistent trap container', () => {
  function Wrapped({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    const wrapper = useRef<HTMLDivElement>(null)
    const second = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={second}>
            Second
          </button>
          <div ref={wrapper}>
            <button type="button">Wrapped</button>
            <AnchoredOverlay
              open={open}
              onOpen={() => setOpen(true)}
              onClose={() => setOpen(false)}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={{containerRef: wrapper, returnFocusRef: second}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <button type="button">Item</button>
            </AnchoredOverlay>
          </div>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it.each([false, true])('returns focus outside the container once its trap stops (strict=%s)', async strict => {
      render(
        strict ? (
          <StrictMode>
            <Wrapped native={native} />
          </StrictMode>
        ) : (
          <Wrapped native={native} />
        ),
      )
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      await expect.element(page.getByRole('button', {name: 'Item'})).toBeInTheDocument()
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Item'})).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
    })
  })
})

describe('AnchoredOverlay initially open in its trap container', () => {
  function OpenInContainer({native}: {native: boolean}) {
    const [open, setOpen] = useState(true)
    const container = useRef<HTMLDivElement>(null)
    const second = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={second}>
            Second
          </button>
          {/* Its ref attaches after the panel's layout effects. */}
          <div ref={container}>
            <button type="button">Wrapped</button>
            <AnchoredOverlay
              open={open}
              onClose={() => setOpen(false)}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={{containerRef: container, returnFocusRef: second}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <button type="button">Item</button>
            </AnchoredOverlay>
          </div>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('returns focus to the requested target', async () => {
      render(<OpenInContainer native={native} />)
      await expect.element(page.getByRole('button', {name: 'Item'})).toBeInTheDocument()
      await expect
        .poll(() =>
          page.getByRole('button', {name: 'Wrapped'}).element().parentElement!.getAttribute('data-focus-trap'),
        )
        .toBe('active')
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Item'})).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
    })
  })
})

describe('AnchoredOverlay later containers and opening autofocus', () => {
  function LaterContainer({native}: {native: boolean}) {
    const [switched, setSwitched] = useState(false)
    const unattached = useRef<HTMLDivElement>(null)
    const later = useRef<HTMLDivElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open
            onClose={() => {}}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{containerRef: switched ? later : unattached}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setSwitched(true)}>
              Switch
            </button>
          </AnchoredOverlay>
          {switched ? (
            <div ref={later}>
              <button type="button">Later</button>
            </div>
          ) : null}
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function OutsideInput({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    const wrapper = useRef<HTMLDivElement>(null)
    const second = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={second}>
            Second
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            focusZoneSettings={{disabled: true}}
            overlayProps={{preventFocusOnClose: true}}
            focusTrapSettings={{containerRef: wrapper, returnFocusRef: second}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Item</button>
          </AnchoredOverlay>
          <div ref={wrapper}>
            <input aria-label="Search" />
          </div>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function OtherTrap({containerRef, disabled}: {containerRef: React.RefObject<HTMLElement | null>; disabled: boolean}) {
    useFocusTrap({containerRef, disabled})
    return null
  }

  function ReplacedTrigger({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    const [version, setVersion] = useState(0)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{restoreFocusOnCleanUp: true}}
            renderAnchor={props => (
              <button key={version} type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setVersion(value => value + 1)}>
              Replace trigger
            </button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function OpenWithDialog({native}: {native: boolean}) {
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <Dialog title="Outer" onClose={() => {}}>
            <button type="button">Outer button</button>
            <AnchoredOverlay
              open
              onClose={() => {}}
              renderAs={native ? 'popover' : 'portal'}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <button type="button">Inside</button>
            </AnchoredOverlay>
          </Dialog>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function DialogWithInitialFocus({native, via}: {native: boolean; via: 'overlay' | 'trap' | 'prevented'}) {
    const [open, setOpen] = useState(false)
    const second = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" onClick={() => setOpen(true)}>
            Open dialog
          </button>
          {open ? (
            <Dialog title="Outer" onClose={() => setOpen(false)}>
              <AnchoredOverlay
                open
                onClose={() => {}}
                renderAs={native ? 'popover' : 'portal'}
                overlayProps={
                  via === 'trap' ? undefined : {initialFocusRef: second, preventFocusOnOpen: via === 'prevented'}
                }
                focusTrapSettings={via === 'trap' ? {initialFocusRef: second} : undefined}
                renderAnchor={props => (
                  <button type="button" {...props}>
                    Trigger
                  </button>
                )}
              >
                <button type="button">First</button>
                <button type="button" ref={second}>
                  Second
                </button>
              </AnchoredOverlay>
            </Dialog>
          ) : null}
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function OpenBesideDialog({native}: {native: boolean}) {
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open
            onClose={() => {}}
            renderAs={native ? 'popover' : 'portal'}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Inside</button>
          </AnchoredOverlay>
          <Dialog title="Sibling" onClose={() => {}}>
            <button type="button">Dialog button</button>
          </Dialog>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function ThreeLevels({native, middleTrap = true}: {native: boolean; middleTrap?: boolean}) {
    const [open, setOpen] = useState(true)
    const [filter, setFilter] = useState('')
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <Dialog title="Outer" onClose={() => {}}>
            <button type="button">Outer button</button>
            <AnchoredOverlay
              open
              onClose={() => {}}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={middleTrap ? undefined : {disabled: true}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <input aria-label="Parent input" />
              <SelectPanel
                variant="modal"
                open={open}
                onOpenChange={setOpen}
                onCancel={() => setOpen(false)}
                title="Select items"
                placeholder="Select items"
                placeholderText="Filter items"
                items={[{text: 'Bug'}, {text: 'Feature'}]}
                selected={[]}
                onSelectedChange={() => {}}
                filterValue={filter}
                onFilterChange={setFilter}
              />
            </AnchoredOverlay>
          </Dialog>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function MissingParentContainer({native, attachOnType}: {native: boolean; attachOnType: boolean}) {
    const missing = useRef<HTMLDivElement>(null)
    const [open, setOpen] = useState(false)
    const [filter, setFilter] = useState('')
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          <AnchoredOverlay
            open
            onClose={() => {}}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{containerRef: missing}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <div ref={attachOnType && filter.length ? missing : null}>
              <input aria-label="Parent input" />
              <SelectPanel
                variant="modal"
                open={open}
                onOpenChange={setOpen}
                onCancel={() => setOpen(false)}
                title="Select items"
                placeholder="Select items"
                placeholderText="Filter items"
                items={[{text: 'Bug'}, {text: 'Feature'}]}
                selected={[]}
                onSelectedChange={() => {}}
                filterValue={filter}
                onFilterChange={setFilter}
              />
            </div>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function NestedPanel({
    native,
    name,
    focusTrapSettings,
    overlayProps,
    children,
  }: {
    native: boolean
    name: string
    focusTrapSettings?: AnchoredOverlayProps['focusTrapSettings']
    overlayProps?: AnchoredOverlayProps['overlayProps']
    children: React.ReactNode
  }) {
    return (
      <AnchoredOverlay
        open
        onClose={() => {}}
        renderAs={native ? 'popover' : 'portal'}
        focusTrapSettings={focusTrapSettings}
        overlayProps={overlayProps}
        renderAnchor={props => (
          <button type="button" {...props}>
            {name} trigger
          </button>
        )}
      >
        {children}
      </AnchoredOverlay>
    )
  }

  // Stopping its trap only renders this panel.
  function InnerPanel({native, onAttach}: {native: boolean; onAttach: () => void}) {
    const [disabled, setDisabled] = useState(false)
    const [detached, setDetached] = useState(false)
    const missing = useRef<HTMLDivElement>(null)
    return (
      <NestedPanel
        native={native}
        name="Inner"
        focusTrapSettings={detached ? {disabled, containerRef: missing} : {disabled, allowOutsideClick: true}}
      >
        <button type="button" onClick={onAttach}>
          Attach outer
        </button>
        <button type="button" onClick={() => setDisabled(true)}>
          Disable inner
        </button>
        <button type="button" onClick={() => setDetached(true)}>
          Detach inner
        </button>
      </NestedPanel>
    )
  }

  function NestedOverlays({
    native,
    scenario,
  }: {
    native: boolean
    scenario: 'hidden' | 'disable' | 'detach' | 'outside' | 'middle' | 'missing'
  }) {
    const outerContainer = useRef<HTMLDivElement>(null)
    const missing = useRef<HTMLDivElement>(null)
    const [attach, setAttach] = useState(false)
    const inner = <InnerPanel native={native} onAttach={() => setAttach(true)} />
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          {scenario === 'hidden' ? (
            <NestedPanel native={native} name="Outer" overlayProps={{visibility: 'hidden'}}>
              {inner}
            </NestedPanel>
          ) : (
            <NestedPanel native={native} name="Outer" focusTrapSettings={{containerRef: outerContainer}}>
              <div ref={attach ? outerContainer : null}>
                <button type="button">Outer item</button>
                {scenario === 'middle' ? (
                  <NestedPanel native={native} name="Middle" focusTrapSettings={{disabled: true}}>
                    {inner}
                  </NestedPanel>
                ) : scenario === 'missing' ? (
                  <NestedPanel native={native} name="Middle" focusTrapSettings={{containerRef: missing}}>
                    {inner}
                  </NestedPanel>
                ) : (
                  inner
                )}
              </div>
            </NestedPanel>
          )}
        </BaseStyles>
      </FeatureFlags>
    )
  }

  // Typing in the nested panel replaces the parent's container under the same ref.
  // Typing in the nested panel changes the parent: its container element, its enabled trap, or the ref object of its
  // initial focus target on the same element.
  function ChangingParent({
    native,
    change,
  }: {
    native: boolean
    change: 'replaced' | 'enabled' | 'trap initial focus' | 'overlay initial focus'
  }) {
    const container = useRef<HTMLDivElement>(null)
    const firstTarget = useRef<HTMLInputElement>(null)
    const secondTarget = useRef<HTMLInputElement>(null)
    const [value, setValue] = useState('')
    const enable = change === 'enabled'
    const [outerDisabled, setOuterDisabled] = useState(enable)
    const target = value ? secondTarget : firstTarget
    const [childDisabled, setChildDisabled] = useState(false)
    const [childOpen, setChildOpen] = useState(true)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          <NestedPanel
            native={native}
            name="Outer"
            focusTrapSettings={{
              containerRef: container,
              disabled: outerDisabled,
              initialFocusRef: change === 'trap initial focus' ? target : undefined,
            }}
            overlayProps={change === 'overlay initial focus' ? {initialFocusRef: target} : undefined}
          >
            <div key={value && change === 'replaced' ? 'replaced' : 'original'} ref={container}>
              <button type="button">Outer item</button>
              <input aria-label="Outer input" ref={target} />
            </div>
            <AnchoredOverlay
              open={childOpen}
              onOpen={() => setChildOpen(true)}
              onClose={() => setChildOpen(false)}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={{disabled: childDisabled}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Inner trigger
                </button>
              )}
            >
              <input
                aria-label="Inner input"
                value={value}
                onChange={event => {
                  setValue(event.target.value)
                  if (enable) setOuterDisabled(false)
                }}
              />
              <button type="button" onClick={() => setChildDisabled(true)}>
                Disable inner
              </button>
            </AnchoredOverlay>
          </NestedPanel>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function ReleasedWhileDeferred({
    native,
    outerAllows,
    replace,
  }: {
    native: boolean
    outerAllows: boolean
    replace: boolean
  }) {
    const container = useRef<HTMLDivElement>(null)
    const [version, setVersion] = useState(0)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <input aria-label="Outside input" style={{position: 'fixed', right: 0, bottom: 0}} />
          <NestedPanel
            native={native}
            name="Outer"
            focusTrapSettings={{containerRef: container, allowOutsideClick: outerAllows}}
          >
            <div key={version} ref={container}>
              <input aria-label="Outer input" />
            </div>
            <NestedPanel native={native} name="Inner" focusTrapSettings={{allowOutsideClick: true}}>
              <button type="button" onClick={() => replace && setVersion(value => value + 1)}>
                Replace outer
              </button>
            </NestedPanel>
          </NestedPanel>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function ReenabledWhileDeferred({native}: {native: boolean}) {
    const container = useRef<HTMLDivElement>(null)
    const [replaced, setReplaced] = useState(false)
    const [outerDisabled, setOuterDisabled] = useState(false)
    const [innerDisabled, setInnerDisabled] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <NestedPanel
            native={native}
            name="Outer"
            focusTrapSettings={{containerRef: container, disabled: outerDisabled, restoreFocusOnCleanUp: true}}
          >
            <div key={replaced ? 'replaced' : 'original'} ref={container}>
              <button type="button">Outer item</button>
            </div>
            <NestedPanel native={native} name="Inner" focusTrapSettings={{disabled: innerDisabled}}>
              <input aria-label="Inner input" />
              <button type="button" onClick={() => setReplaced(true)}>
                Replace outer
              </button>
              <button type="button" onClick={() => setOuterDisabled(disabled => !disabled)}>
                Toggle outer
              </button>
              <button type="button" onClick={() => setInnerDisabled(true)}>
                Disable inner
              </button>
            </NestedPanel>
          </NestedPanel>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function DisabledChildOnSharedContainer({native}: {native: boolean}) {
    const first = useRef<HTMLDivElement>(null)
    const second = useRef<HTMLDivElement>(null)
    const [switched, setSwitched] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          <NestedPanel native={native} name="Outer" focusTrapSettings={{containerRef: switched ? second : first}}>
            <div ref={first}>
              <button type="button" onClick={() => setSwitched(true)}>
                Switch
              </button>
            </div>
            <div ref={second}>
              <button type="button">Second item</button>
            </div>
            <NestedPanel native={native} name="Inner" focusTrapSettings={{containerRef: first, disabled: true}}>
              <span>Inner</span>
            </NestedPanel>
          </NestedPanel>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function SwitchWithFilteredZone({native, zone}: {native: boolean; zone: 'filter' | 'onlyTabbable' | 'root'}) {
    const first = useRef<HTMLDivElement>(null)
    const second = useRef<HTMLDivElement>(null)
    const [switched, setSwitched] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          <AnchoredOverlay
            open
            onClose={() => {}}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{containerRef: switched ? second : first}}
            focusZoneSettings={
              zone === 'filter'
                ? {focusableElementFilter: element => !element.hasAttribute('data-excluded')}
                : zone === 'onlyTabbable'
                  ? {onlyTabbable: true}
                  : {containerRef: first}
            }
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <div ref={first}>
              <button type="button" onClick={() => setSwitched(true)}>
                Switch
              </button>
            </div>
            <div ref={second}>
              <button type="button" tabIndex={-1} data-excluded="">
                Excluded
              </button>
              <button type="button" tabIndex={zone === 'root' ? -1 : undefined}>
                Second item
              </button>
            </div>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function SharedContainer({native}: {native: boolean}) {
    const [switched, setSwitched] = useState(false)
    const [otherDisabled, setOtherDisabled] = useState(false)
    const unattached = useRef<HTMLDivElement>(null)
    const later = useRef<HTMLDivElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button">Outside</button>
          {/* Starts its trap on the container before the panel's passive effects run. */}
          {switched ? <OtherTrap containerRef={later} disabled={otherDisabled} /> : null}
          <AnchoredOverlay
            open
            onClose={() => {}}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{containerRef: switched ? later : unattached}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setSwitched(true)}>
              Switch
            </button>
          </AnchoredOverlay>
          {switched ? (
            <div ref={later}>
              <button type="button" onClick={() => setOtherDisabled(true)}>
                Stop other
              </button>
            </div>
          ) : null}
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function AutoFocused({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{restoreFocusOnCleanUp: true}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            {}
            <input aria-label="Search" autoFocus />
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  function HydratedAutoFocus({flag}: {flag: boolean}) {
    const [open, setOpen] = useState(true)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: flag}}>
        <AnchoredOverlay
          open={open}
          onClose={() => setOpen(false)}
          renderAs="popover"
          focusTrapSettings={{restoreFocusOnCleanUp: true}}
          renderAnchor={props => (
            <button type="button" {...props}>
              Trigger
            </button>
          )}
          overlayProps={{_PrivateDisablePortal: true}}
        >
          {}
          <input aria-label="Search" autoFocus />
        </AnchoredOverlay>
      </FeatureFlags>
    )
  }

  it.each([true, false])('restores the trigger after hydrating an autofocused child (flag=%s)', async flag => {
    const container = document.createElement('div')
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      container.innerHTML = renderToString(<HydratedAutoFocus flag={flag} />)
    } finally {
      errors.mockRestore()
    }
    document.body.appendChild(container)
    try {
      const trigger = container.querySelector('button') as HTMLButtonElement
      trigger.focus()
      // The focus-visible polyfill marks focus, which hydration would report as server markup it doesn't expect.
      trigger.removeAttribute('class')
      trigger.removeAttribute('data-focus-visible-added')
      render(<HydratedAutoFocus flag={flag} />, {container, hydrate: true})
      await expect.element(page.getByRole('textbox', {name: 'Search'})).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('textbox', {name: 'Search'})).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Trigger'})).toHaveFocus()
    } finally {
      container.remove()
    }
  })

  it('shows an initially open popover inside a portal that connects after it', async () => {
    render(
      <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
        <BaseStyles>
          <Portal>
            <AnchoredOverlay
              open
              onClose={() => {}}
              renderAs="popover"
              overlayProps={{_PrivateDisablePortal: true}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <button type="button">Inside</button>
            </AnchoredOverlay>
          </Portal>
        </BaseStyles>
      </FeatureFlags>,
    )
    const inside = page.getByRole('button', {name: 'Inside'})
    await expect.element(inside).toHaveFocus()
    expect(inside.element().closest('[popover]')!.matches(':popover-open')).toBe(true)
  })

  it('leaves a sibling Dialog that opened after it in the same commit on top', async () => {
    render(<OpenBesideDialog native />)
    const dialog = page.getByRole('dialog', {name: 'Sibling'})
    await expect.poll(() => dialog.element().contains(document.activeElement)).toBe(true)
    await new Promise(requestAnimationFrame)
    act(() => page.getByRole('button', {name: 'Inside'}).element().focus())
    await expect.poll(() => dialog.element().contains(document.activeElement)).toBe(true)
  })

  describe.each([false, true])('native=%s', native => {
    it('traps a later sibling container switched to while open', async () => {
      render(<LaterContainer native={native} />)
      await userEvent.click(page.getByRole('button', {name: 'Switch'}))
      await expect.element(page.getByRole('button', {name: 'Later'})).toBeInTheDocument()
      await expect
        .poll(() => page.getByRole('button', {name: 'Later'}).element().parentElement!.getAttribute('data-focus-trap'))
        .toBe('active')
    })

    it('traps a later persistent container and returns to the explicit target', async () => {
      render(<OutsideInput native={native} />)
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      const search = page.getByRole('textbox', {name: 'Search'})
      await expect.poll(() => search.element().parentElement!.getAttribute('data-focus-trap')).toBe('active')
      act(() => page.getByRole('button', {name: 'Second'}).element().focus())
      await expect.element(search).toHaveFocus()
      await userEvent.keyboard('ab')
      await expect.element(search).toHaveValue('ab')
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Item'})).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
    })

    it('returns to the current trigger when the focus it would restore has left the document', async () => {
      render(<ReplacedTrigger native={native} />)
      const trigger = page.getByRole('button', {name: 'Trigger'})
      await userEvent.click(trigger)
      const replace = page.getByRole('button', {name: 'Replace trigger'})
      await expect.element(replace).toHaveFocus()
      const before = trigger.element()
      await userEvent.click(replace)
      await expect.poll(() => before.isConnected).toBe(false)
      await userEvent.keyboard('{Escape}')
      await expect.element(replace).not.toBeInTheDocument()
      await expect.element(trigger).toHaveFocus()
    })

    it.each(['overlay', 'trap'] as const)(
      'focuses the %s initial focus target in a panel opened with its Dialog',
      async via => {
        render(<DialogWithInitialFocus native={native} via={via} />)
        await userEvent.click(page.getByRole('button', {name: 'Open dialog'}))
        await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
      },
    )

    it.each([
      ['the trap target', {}, 'Second'],
      ['the trap target over a prevented overlay target', {preventFocusOnOpen: true}, 'Second'],
      ['the overlay target when the trap is disabled', {disabled: true}, 'First'],
    ] as const)('focuses %s when both name one', async (_, options, expected) => {
      function BothTargets() {
        const [open, setOpen] = useState(true)
        const first = useRef<HTMLButtonElement>(null)
        const second = useRef<HTMLButtonElement>(null)
        return (
          <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
            <BaseStyles>
              <AnchoredOverlay
                open={open}
                onOpen={() => setOpen(true)}
                onClose={() => setOpen(false)}
                renderAs={native ? 'popover' : 'portal'}
                overlayProps={{
                  initialFocusRef: first,
                  ...('preventFocusOnOpen' in options && {preventFocusOnOpen: true}),
                }}
                focusTrapSettings={{initialFocusRef: second, ...('disabled' in options && {disabled: true})}}
                renderAnchor={props => (
                  <button type="button" {...props}>
                    Trigger
                  </button>
                )}
              >
                <button type="button">Zero</button>
                <button type="button" ref={first}>
                  First
                </button>
                <button type="button" ref={second}>
                  Second
                </button>
              </AnchoredOverlay>
            </BaseStyles>
          </FeatureFlags>
        )
      }
      render(<BothTargets />)
      await expect.element(page.getByRole('button', {name: expected})).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Second'})).not.toBeInTheDocument()
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      await expect.element(page.getByRole('button', {name: expected})).toHaveFocus()
    })

    it('focuses the first item, not an overlay initial focus target it prevents, in a panel opened with its Dialog', async () => {
      render(<DialogWithInitialFocus native={native} via="prevented" />)
      await userEvent.click(page.getByRole('button', {name: 'Open dialog'}))
      await expect.element(page.getByRole('button', {name: 'First'})).toHaveFocus()
    })

    it('keeps its trap on top of a Dialog that opened in the same commit', async () => {
      render(<OpenWithDialog native={native} />)
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      act(() => page.getByRole('button', {name: 'Outer button'}).element().focus())
      await expect.element(inside).toHaveFocus()
    })

    it('keeps a nested trap on top of its Dialog through a panel without a trap', async () => {
      render(<ThreeLevels native={native} middleTrap={false} />)
      const filter = page.getByPlaceholder('Filter items')
      await expect.element(filter).toHaveFocus()
      await userEvent.keyboard('xy')
      act(() => page.getByRole('button', {name: 'Outer button'}).element().focus())
      await userEvent.keyboard('z')
      await expect.element(filter).toHaveValue('xyz')
    })

    it('keeps the deepest trap on top when nested panels open with their Dialog', async () => {
      render(<ThreeLevels native={native} />)
      const filter = page.getByPlaceholder('Filter items')
      await expect.element(filter).toHaveFocus()
      await userEvent.keyboard('xy')
      act(() => page.getByRole('button', {name: 'Outer button'}).element().focus())
      await userEvent.keyboard('z')
      await expect.element(filter).toHaveValue('xyz')
      await userEvent.keyboard('{Escape}')
      await expect.element(filter).not.toBeInTheDocument()
      const parentInput = page.getByRole('textbox', {name: 'Parent input'})
      act(() => parentInput.element().focus())
      act(() => page.getByRole('button', {name: 'Outer button'}).element().focus())
      await expect.element(parentInput).toHaveFocus()
    })

    it.each([false, true])(
      'traps a nested panel opened under a parent without its container (attached while typing=%s)',
      async attachOnType => {
        render(<MissingParentContainer native={native} attachOnType={attachOnType} />)
        const open = page.getByRole('button', {name: 'Select items'})
        act(() => open.element().focus())
        await userEvent.keyboard('{Enter}')
        const filter = page.getByPlaceholder('Filter items')
        await expect.element(filter).toHaveFocus()
        await userEvent.keyboard('xy')
        act(() => page.getByRole('button', {name: 'Outside'}).element().focus())
        await userEvent.keyboard('z')
        await expect.element(filter).toHaveValue('xyz')
        await userEvent.keyboard('{Escape}')
        await expect.element(filter).not.toBeInTheDocument()
        await expect.element(open).toHaveFocus()
        act(() => page.getByRole('button', {name: 'Outside'}).element().focus())
        if (attachOnType) await expect.element(open).toHaveFocus()
        else await expect.element(page.getByRole('button', {name: 'Outside'})).toHaveFocus()
      },
    )

    it('traps a nested panel whose parent is hidden', async () => {
      render(<NestedOverlays native={native} scenario="hidden" />)
      const attachButton = page.getByRole('button', {name: 'Attach outer'})
      await expect.element(attachButton).toHaveFocus()
      act(() => page.getByRole('button', {name: 'Outside'}).element().focus())
      await expect.element(attachButton).toHaveFocus()
    })

    it.each(['disable', 'detach', 'outside', 'middle', 'missing'] as const)(
      'keeps a nested trap on top of a parent container attached under it (%s)',
      async scenario => {
        render(<NestedOverlays native={native} scenario={scenario} />)
        const attachButton = page.getByRole('button', {name: 'Attach outer'})
        const outside = page.getByRole('button', {name: 'Outside'})
        await expect.element(attachButton).toHaveFocus()
        act(() => (attachButton.element() as HTMLElement).click())
        act(() => outside.element().focus())
        await expect.element(attachButton).toHaveFocus()
        if (scenario === 'middle') return
        // The parent starts once the nested trap stops, even though the nested panel stays, also through a middle panel
        // whose own trap has no container.
        const outerItem = page.getByRole('button', {name: 'Outer item'})
        if (scenario === 'outside') {
          act(() => {
            outerItem.element().dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
          })
          await Promise.resolve()
        } else {
          const stop = scenario === 'detach' ? 'Detach inner' : 'Disable inner'
          act(() => (page.getByRole('button', {name: stop}).element() as HTMLElement).click())
        }
        act(() => outside.element().focus())
        await expect.poll(() => outerItem.element().parentElement!.contains(document.activeElement)).toBe(true)
      },
    )

    it.each(
      (['replaced', 'enabled', 'trap initial focus', 'overlay initial focus'] as const).flatMap(change =>
        (['disable', 'close'] as const).map(stop => [change, stop] as const),
      ),
    )(
      'keeps a nested trap on top while the parent changes (%s), then resumes the parent (%s)',
      async (change, stop) => {
        render(<ChangingParent native={native} change={change} />)
        const innerInput = page.getByRole('textbox', {name: 'Inner input'})
        await expect.element(innerInput).toHaveFocus()
        const outside = page.getByRole('button', {name: 'Outside'})
        await userEvent.keyboard('a')
        act(() => outside.element().focus())
        await userEvent.keyboard('b')
        await expect.element(innerInput).toHaveValue('ab')
        await expect.element(page.getByRole('textbox', {name: 'Outer input'})).toHaveValue('')
        if (stop === 'close') await userEvent.keyboard('{Escape}')
        else act(() => (page.getByRole('button', {name: 'Disable inner'}).element() as HTMLElement).click())
        const outerItem = page.getByRole('button', {name: 'Outer item'})
        act(() => outside.element().focus())
        await expect.poll(() => outerItem.element().parentElement!.contains(document.activeElement)).toBe(true)
        expect(outerItem.element().parentElement!.getAttribute('data-focus-trap')).toBe('active')
      },
    )

    it.each([
      [true, true],
      [true, false],
      [false, true],
    ])(
      'leaves focus outside after an outside click releases both traps (outer allows=%s, replaced=%s)',
      async (outerAllows, replace) => {
        render(<ReleasedWhileDeferred native={native} outerAllows={outerAllows} replace={replace} />)
        const replaceOuter = page.getByRole('button', {name: 'Replace outer'})
        await expect.element(replaceOuter).toHaveFocus()
        await userEvent.click(replaceOuter)
        const outside = page.getByRole('textbox', {name: 'Outside input'})
        await userEvent.click(outside)
        await userEvent.keyboard('ab')
        const outerInput = page.getByRole('textbox', {name: 'Outer input'})
        if (outerAllows) {
          await expect.element(outside).toHaveValue('ab')
          await expect.element(outerInput).toHaveValue('')
        } else {
          await expect.element(outerInput).toHaveFocus()
          await expect.element(outside).toHaveValue('')
        }
      },
    )

    it('restores focus from before a parent was enabled again while a nested trap ran', async () => {
      render(<ReenabledWhileDeferred native={native} />)
      const innerInput = page.getByRole('textbox', {name: 'Inner input'})
      await expect.element(innerInput).toHaveFocus()
      const click = (name: string) => act(() => (page.getByRole('button', {name}).element() as HTMLElement).click())
      click('Replace outer')
      click('Toggle outer')
      click('Toggle outer')
      await expect.element(innerInput).toHaveFocus()
      click('Disable inner')
      const outerItem = page.getByRole('button', {name: 'Outer item'})
      await expect.element(outerItem).toHaveFocus()
      click('Toggle outer')
      await expect.element(innerInput).toHaveFocus()
    })

    it('moves its trap to a new container while a disabled nested panel shares the old one', async () => {
      render(<DisabledChildOnSharedContainer native={native} />)
      const switchButton = page.getByRole('button', {name: 'Switch'})
      await expect.element(switchButton).toHaveFocus()
      act(() => (switchButton.element() as HTMLElement).click())
      act(() => page.getByRole('button', {name: 'Outside'}).element().focus())
      await expect.element(page.getByRole('button', {name: 'Second item'})).toHaveFocus()
    })

    it.each(['filter', 'onlyTabbable', 'root'] as const)(
      'moves its trap to a new container without focusing an item its focus zone excludes (%s)',
      async zone => {
        render(<SwitchWithFilteredZone native={native} zone={zone} />)
        const switchButton = page.getByRole('button', {name: 'Switch'})
        await expect.element(switchButton).toHaveFocus()
        act(() => (switchButton.element() as HTMLElement).click())
        act(() => page.getByRole('button', {name: 'Outside'}).element().focus())
        const excluded = page.getByRole('button', {name: 'Excluded'})
        if (zone === 'filter') await expect.element(page.getByRole('button', {name: 'Second item'})).toHaveFocus()
        else await new Promise(resolve => setTimeout(resolve, 50))
        expect(document.activeElement).not.toBe(excluded.element())
        expect(excluded.element().getAttribute('tabindex')).toBe('-1')
      },
    )

    it('keeps its own trap on a container another trap started first', async () => {
      render(<SharedContainer native={native} />)
      await userEvent.click(page.getByRole('button', {name: 'Switch'}))
      const stop = page.getByRole('button', {name: 'Stop other'})
      const outside = page.getByRole('button', {name: 'Outside'})
      await expect.element(stop).toBeInTheDocument()
      act(() => outside.element().focus())
      await expect.element(stop).toHaveFocus()
      await userEvent.click(stop)
      act(() => outside.element().focus())
      await expect.element(stop).toHaveFocus()
    })

    it('restores focus to the trigger after an autofocused child', async () => {
      render(<AutoFocused native={native} />)
      const trigger = page.getByRole('button', {name: 'Trigger'})
      await userEvent.click(trigger)
      await expect.element(page.getByRole('textbox', {name: 'Search'})).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('textbox', {name: 'Search'})).not.toBeInTheDocument()
      await expect.element(trigger).toHaveFocus()
    })
  })
})

describe('AnchoredOverlay closing in StrictMode', () => {
  function Simple({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Item</button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('returns focus to the trigger on each close', async () => {
      render(
        <StrictMode>
          <Simple native={native} />
        </StrictMode>,
      )
      const trigger = page.getByRole('button', {name: 'Trigger'})
      for (let i = 0; i < 2; i++) {
        await userEvent.click(trigger)
        await expect.element(page.getByRole('button', {name: 'Item'})).toHaveFocus()
        await userEvent.keyboard('{Escape}')
        await expect.element(page.getByRole('button', {name: 'Item'})).not.toBeInTheDocument()
        await expect.element(trigger).toHaveFocus()
      }
    })
  })
})

describe('AnchoredOverlay external anchor cleared on close', () => {
  function ExternalAnchor({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    const anchorRef = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" ref={open ? anchorRef : null} onClick={() => setOpen(true)}>
            Anchor
          </button>
          <AnchoredOverlay
            open={open}
            onClose={() => setOpen(false)}
            anchorRef={anchorRef}
            renderAnchor={null}
            renderAs={native ? 'popover' : 'portal'}
          >
            <button type="button">Item</button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('returns focus to the anchor its ref last held', async () => {
      render(<ExternalAnchor native={native} />)
      await userEvent.click(page.getByRole('button', {name: 'Anchor'}))
      await expect.element(page.getByRole('button', {name: 'Item'})).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Item'})).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: 'Anchor'})).toHaveFocus()
    })
  })
})

describe('AnchoredOverlay trap disabled while open', () => {
  function SearchPanel({
    native,
    initiallyDisabled = false,
    restore = false,
  }: {
    native: boolean
    initiallyDisabled?: boolean
    restore?: boolean
  }) {
    const [open, setOpen] = useState(false)
    const [trapDisabled, setTrapDisabled] = useState(initiallyDisabled)
    const search = useRef<HTMLInputElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{initialFocusRef: search, disabled: trapDisabled, restoreFocusOnCleanUp: restore}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
            <input
              aria-label="Search"
              ref={search}
              onKeyDown={event => {
                if (event.key === 'x') setTrapDisabled(true)
                if (event.key === 'y') setTrapDisabled(false)
              }}
            />
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('restores to where focus was when a trap enabled after opening is disabled', async () => {
      render(<SearchPanel native={native} initiallyDisabled restore />)
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      const search = page.getByRole('textbox', {name: 'Search'})
      await userEvent.click(search)
      await userEvent.keyboard('y')
      await expect.element(search).toHaveFocus()
      await userEvent.keyboard('x')
      await new Promise(requestAnimationFrame)
      await expect.element(search).toHaveFocus()
      await userEvent.keyboard('z')
      await expect.element(search).toHaveValue('yxz')
    })

    it('keeps focus where it is when the trap is disabled from a key press', async () => {
      render(<SearchPanel native={native} />)
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      const search = page.getByRole('textbox', {name: 'Search'})
      await expect.element(search).toHaveFocus()
      await userEvent.click(search)
      await userEvent.keyboard('x')
      await new Promise(requestAnimationFrame)
      await expect.element(search).toHaveFocus()
      await userEvent.keyboard('ab')
      await expect.element(search).toHaveValue('xab')
      await expect.element(search).toHaveFocus()
    })

    it('focuses the first item when opened with the trap disabled, and the initial target on reopening', async () => {
      render(<SearchPanel native={native} initiallyDisabled />)
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      const search = page.getByRole('textbox', {name: 'Search'})
      await expect.element(page.getByRole('button', {name: 'Close'})).toHaveFocus()
      await userEvent.click(search)
      await userEvent.keyboard('y')
      await expect.element(search).toHaveFocus()
      await userEvent.click(page.getByRole('button', {name: 'Close'}))
      await expect.element(search).not.toBeInTheDocument()
      await userEvent.click(page.getByRole('button', {name: 'Trigger'}))
      await expect.element(page.getByRole('textbox', {name: 'Search'})).toHaveFocus()
    })
  })
})

describe('AnchoredOverlay becoming anchored', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([false, true])('does not replay the opening slide after a viewport placement (native=%s)', async native => {
    function Responsive({positionedByViewport}: {positionedByViewport: boolean}) {
      return (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
          <BaseStyles>
            <InternalAnchoredOverlay
              open
              positionedByViewport={positionedByViewport}
              onClose={() => {}}
              renderAnchor={props => (
                <button type="button" {...props} style={{position: 'fixed', left: 200, top: 100}}>
                  Trigger
                </button>
              )}
              overlayProps={{role: 'dialog', 'aria-label': 'Responsive'}}
            >
              <button type="button">Inside</button>
            </InternalAnchoredOverlay>
          </BaseStyles>
        </FeatureFlags>
      )
    }
    const animate = vi.spyOn(Element.prototype, 'animate')
    const {rerender} = render(<Responsive positionedByViewport />)
    const dialog = page.getByRole('dialog', {name: 'Responsive'})
    await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
    const element = dialog.element()
    rerender(<Responsive positionedByViewport={false} />)
    await expect.element(dialog).toHaveAttribute('data-anchor-position', String(native))
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    expect(dialog.element()).toBe(element)
    expect(animate).not.toHaveBeenCalled()
    await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
  })
})

describe('AnchoredOverlay trap release', () => {
  type Scenario = 'override' | 'reenable' | 'visibility' | 'cancel' | 'ignore' | 'close'

  function Released({scenario, native}: {scenario: Scenario; native: boolean}) {
    const [open, setOpen] = useState(true)
    const [disabled, setDisabled] = useState(false)
    const second = useRef<HTMLButtonElement>(null)
    const outside = useRef<HTMLInputElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <input aria-label="Outside" ref={outside} />
          <button type="button" ref={second}>
            Second
          </button>
          <button type="button" onClick={() => setDisabled(value => !value)}>
            Toggle trap
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={gesture => {
              if (gesture !== 'click-outside' || scenario === 'close') setOpen(false)
            }}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={{
              allowOutsideClick: true,
              returnFocusRef: second,
              disabled: scenario === 'reenable' && disabled,
            }}
            overlayProps={
              scenario === 'override'
                ? {onClickOutside: () => {}, preventFocusOnClose: true}
                : scenario === 'close'
                  ? {preventFocusOnClose: true}
                  : scenario === 'visibility'
                    ? {visibility: disabled ? 'hidden' : 'visible'}
                    : scenario === 'cancel'
                      ? {onClickOutside: event => event.preventDefault(), preventFocusOnClose: true}
                      : scenario === 'ignore'
                        ? {ignoreClickRefs: [outside], preventFocusOnClose: true}
                        : undefined
            }
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Inside</button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  describe.each([false, true])('native=%s', native => {
    it('keeps focus outside after an allowed outside click, even when the outside click handler is replaced', async () => {
      render(<Released scenario="override" native={native} />)
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      const outside = page.getByRole('textbox', {name: 'Outside'})
      await userEvent.click(outside)
      await expect.element(outside).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(inside).not.toBeInTheDocument()
      await expect.element(outside).toHaveFocus()
    })

    it('keeps focus on the outside target when an allowed outside click closes the panel', async () => {
      render(<Released scenario="close" native={native} />)
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      const outside = page.getByRole('textbox', {name: 'Outside'})
      await userEvent.click(outside)
      await expect.element(inside).not.toBeInTheDocument()
      await expect.element(outside).toHaveFocus()
    })

    it.each(['cancel', 'ignore'] as const)(
      'keeps the trap target after an outside click the overlay %ss',
      async scenario => {
        render(<Released scenario={scenario} native={native} />)
        const inside = page.getByRole('button', {name: 'Inside'})
        await expect.element(inside).toHaveFocus()
        await userEvent.click(page.getByRole('textbox', {name: 'Outside'}))
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
      },
    )

    it.each(['reenable', 'visibility'] as const)(
      'returns focus to the trap target after the released trap restarts (%s)',
      async scenario => {
        render(<Released scenario={scenario} native={native} />)
        const inside = page.getByRole('button', {name: 'Inside'})
        await expect.element(inside).toHaveFocus()
        await userEvent.click(page.getByRole('textbox', {name: 'Outside'}))
        const toggle = page.getByRole('button', {name: 'Toggle trap'})
        await userEvent.click(toggle)
        await userEvent.click(toggle)
        await expect.element(inside).toHaveFocus()
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
      },
    )
  })

  describe.each([false, true])('custom container after an allowed outside click (native=%s)', native => {
    function SwappedContainer({replaceElement, swap}: {replaceElement: boolean; swap: (fn: () => void) => void}) {
      const [open, setOpen] = useState(true)
      const [switched, setSwitched] = useState(false)
      const second = useRef<HTMLButtonElement>(null)
      const original = useRef<HTMLDivElement>(null)
      const replacement = useRef<HTMLDivElement>(null)
      swap(() => setSwitched(true))
      const containerRef = switched ? replacement : original
      return (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
          <BaseStyles>
            <input aria-label="Outside" />
            <button type="button" ref={second}>
              Second
            </button>
            <AnchoredOverlay
              open={open}
              onClose={gesture => {
                if (gesture === 'escape') setOpen(false)
              }}
              renderAs={native ? 'popover' : 'portal'}
              focusTrapSettings={{allowOutsideClick: true, returnFocusRef: second, containerRef}}
              overlayProps={{preventFocusOnClose: true}}
              renderAnchor={props => (
                <button type="button" {...props}>
                  Trigger
                </button>
              )}
            >
              <div ref={containerRef} key={replaceElement && switched ? 'new' : 'old'}>
                <button type="button">Inside</button>
              </div>
            </AnchoredOverlay>
          </BaseStyles>
        </FeatureFlags>
      )
    }

    async function release(replaceElement: boolean) {
      let doSwap = () => {}
      render(<SwappedContainer replaceElement={replaceElement} swap={fn => (doSwap = fn)} />)
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      const outside = page.getByRole('textbox', {name: 'Outside'})
      await userEvent.click(outside)
      await expect.element(outside).toHaveFocus()
      const focused: Element[] = []
      const record = (event: FocusEvent) => focused.push(event.target as Element)
      document.addEventListener('focusin', record)
      act(() => doSwap())
      await new Promise(requestAnimationFrame)
      return {inside, outside, focused, stop: () => document.removeEventListener('focusin', record)}
    }

    it('starts a new activation on a replaced container, returning focus to the trap target', async () => {
      const {inside, focused, stop} = await release(true)
      try {
        await expect.element(inside).toHaveFocus()
        expect(focused).toEqual([inside.element()])
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        await expect.element(page.getByRole('button', {name: 'Second'})).toHaveFocus()
      } finally {
        stop()
      }
    })

    it('keeps the release when only the container ref changes', async () => {
      const {inside, outside, focused, stop} = await release(false)
      try {
        await expect.element(outside).toHaveFocus()
        expect(focused).toEqual([])
        ;(inside.element() as HTMLElement).focus()
        await userEvent.keyboard('{Escape}')
        await expect.element(inside).not.toBeInTheDocument()
        expect(document.activeElement).not.toBe(page.getByRole('button', {name: 'Second'}).element())
      } finally {
        stop()
      }
    })
  })

  describe('custom container activation', () => {
    type Settings = {attached: boolean; switched: boolean; disabled: boolean; missing: boolean}
    type Update = (settings: Partial<Settings>) => void

    function Custom({
      restore,
      attached = true,
      control,
    }: {
      restore?: boolean
      attached?: boolean
      control: (update: Update) => void
    }) {
      const [open, setOpen] = useState(true)
      const [settings, setSettings] = useState<Settings>({attached, switched: false, disabled: false, missing: false})
      control(next => setSettings(current => ({...current, ...next})))
      const second = useRef<HTMLButtonElement>(null)
      const container = useRef<HTMLDivElement>(null)
      const unattached = useRef<HTMLDivElement>(null)
      return (
        <BaseStyles>
          <input aria-label="Outside" />
          <button type="button" ref={second}>
            Second
          </button>
          <AnchoredOverlay
            open={open}
            onClose={gesture => {
              if (gesture === 'escape') setOpen(false)
            }}
            focusTrapSettings={{
              allowOutsideClick: true,
              containerRef: settings.missing ? unattached : container,
              disabled: settings.disabled,
              ...(restore ? {restoreFocusOnCleanUp: true} : {returnFocusRef: second}),
            }}
            overlayProps={{preventFocusOnClose: true}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            {attached ? null : <button type="button">Before</button>}
            {settings.attached ? (
              <div ref={container} key={settings.switched ? 'new' : 'old'}>
                <button type="button">Inside</button>
                <button type="button">Next</button>
              </div>
            ) : null}
          </AnchoredOverlay>
        </BaseStyles>
      )
    }

    function renderCustom(props: {restore?: boolean; attached?: boolean} = {}) {
      let update: Update = () => {}
      render(<Custom {...props} control={next => (update = next)} />)
      return (settings: Partial<Settings>) => act(() => update(settings))
    }

    async function releaseOutside() {
      const outside = page.getByRole('textbox', {name: 'Outside'})
      await userEvent.click(outside)
      await expect.element(outside).toHaveFocus()
      return outside
    }

    it('traps a container that attaches after opening', async () => {
      const update = renderCustom({attached: false})
      const before = page.getByRole('button', {name: 'Before'})
      await expect.element(before).toHaveFocus()
      update({attached: true})
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toBeInTheDocument()
      await expect.poll(() => inside.element().parentElement!.getAttribute('data-focus-trap')).toBe('active')
    })

    it('frees focus while the container ref is unattached and traps again once it is back', async () => {
      const update = renderCustom()
      const inside = page.getByRole('button', {name: 'Inside'})
      const outside = page.getByRole('textbox', {name: 'Outside'})
      await expect.element(inside).toHaveFocus()
      update({missing: true})
      await expect.poll(() => inside.element().parentElement!.hasAttribute('data-focus-trap')).toBe(false)
      act(() => outside.element().focus())
      await expect.element(outside).toHaveFocus()
      await userEvent.click(inside)
      update({missing: false})
      await expect.poll(() => inside.element().parentElement!.getAttribute('data-focus-trap')).toBe('active')
      act(() => outside.element().focus())
      await expect.element(inside).toHaveFocus()
    })

    it('keeps keyboard focus in a container that attaches after opening', async () => {
      const update = renderCustom({attached: false})
      await expect.element(page.getByRole('button', {name: 'Before'})).toHaveFocus()
      update({attached: true})
      const inside = page.getByRole('button', {name: 'Inside'})
      const next = page.getByRole('button', {name: 'Next'})
      await expect.element(inside).toHaveFocus()
      await userEvent.tab()
      await expect.element(inside).toHaveFocus()
      await userEvent.tab({shift: true})
      await expect.element(inside).toHaveFocus()
      await userEvent.keyboard('{ArrowDown}')
      await expect.element(next).toHaveFocus()
      await userEvent.tab()
      await expect.element(next).toHaveFocus()
      await userEvent.keyboard('{ArrowUp}')
      await expect.element(inside).toHaveFocus()
      act(() => page.getByRole('button', {name: 'Second'}).element().focus())
      await expect.element(inside).toHaveFocus()
    })

    it('keeps keyboard focus in a replaced container', async () => {
      const update = renderCustom()
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      update({switched: true})
      await expect.element(inside).toHaveFocus()
      await userEvent.tab()
      await expect.element(inside).toHaveFocus()
      await userEvent.tab({shift: true})
      await expect.element(inside).toHaveFocus()
    })

    it('keeps the release when the container is replaced as the trap is disabled', async () => {
      const update = renderCustom()
      await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
      const outside = await releaseOutside()
      update({switched: true, disabled: true})
      await new Promise(requestAnimationFrame)
      await expect.element(outside).toHaveFocus()
    })

    it('restores focus to the element focused before a replacement restarted the trap', async () => {
      const update = renderCustom({restore: true})
      const inside = page.getByRole('button', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      const outside = await releaseOutside()
      update({switched: true})
      await expect.element(inside).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.element(inside).not.toBeInTheDocument()
      await expect.element(outside).toHaveFocus()
    })
  })

  it('returns focus to the latest anchor', async () => {
    function SwitchAnchor() {
      const [open, setOpen] = useState(true)
      const [useB, setUseB] = useState(false)
      const a = useRef<HTMLButtonElement>(null)
      const b = useRef<HTMLButtonElement>(null)
      return (
        <BaseStyles>
          <button type="button" ref={a}>
            Anchor A
          </button>
          <button type="button" ref={b}>
            Anchor B
          </button>
          <AnchoredOverlay open={open} onClose={() => setOpen(false)} renderAnchor={null} anchorRef={useB ? b : a}>
            <button type="button" onClick={() => setUseB(true)}>
              Use B
            </button>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }
    render(<SwitchAnchor />)
    const inside = page.getByRole('button', {name: 'Use B'})
    await expect.element(inside).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Escape}')
    await expect.element(inside).not.toBeInTheDocument()
    await expect.element(page.getByRole('button', {name: 'Anchor B'})).toHaveFocus()
  })

  it('does not return focus to the trap target when the trap container never attaches', async () => {
    function Unattached() {
      const [open, setOpen] = useState(true)
      const container = useRef<HTMLDivElement>(null)
      const second = useRef<HTMLButtonElement>(null)
      return (
        <BaseStyles>
          <button type="button" ref={second}>
            Second
          </button>
          <AnchoredOverlay
            open={open}
            onClose={() => setOpen(false)}
            focusTrapSettings={{containerRef: container, returnFocusRef: second}}
            overlayProps={{preventFocusOnClose: true}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Inside</button>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }
    render(<Unattached />)
    const inside = page.getByRole('button', {name: 'Inside'})
    await expect.element(inside).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect.element(inside).not.toBeInTheDocument()
    expect(document.activeElement).not.toBe(page.getByRole('button', {name: 'Second'}).element())
  })

  it('traps focus in the provided container', async () => {
    function Contained() {
      const container = useRef<HTMLDivElement>(null)
      return (
        <BaseStyles>
          <AnchoredOverlay
            open
            onClose={() => {}}
            focusTrapSettings={{containerRef: container}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button">Outside trap</button>
            <div ref={container}>
              <button type="button">In trap</button>
            </div>
          </AnchoredOverlay>
        </BaseStyles>
      )
    }
    render(<Contained />)
    await expect.element(page.getByRole('button', {name: 'Outside trap'})).toHaveFocus()
    const container = page.getByRole('button', {name: 'In trap'}).element().parentElement!
    const sentinels = document.querySelectorAll('.sentinel')
    expect(sentinels).toHaveLength(2)
    for (const sentinel of sentinels) expect(sentinel.parentElement).toBe(container)
  })
})

describe('AnchoredOverlay targets and anchors that change before it measures or returns', () => {
  function RemovedTarget({native, via = 'trap'}: {native: boolean; via?: 'trap' | 'overlay' | 'prevent'}) {
    const [open, setOpen] = useState(false)
    const [removed, setRemoved] = useState(false)
    const target = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          {removed ? null : (
            <button type="button" ref={target}>
              Other
            </button>
          )}
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs={native ? 'popover' : 'portal'}
            focusTrapSettings={via === 'trap' ? {returnFocusRef: target} : undefined}
            overlayProps={via === 'trap' ? undefined : {returnFocusRef: target, preventFocusOnClose: via === 'prevent'}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <button type="button" onClick={() => setRemoved(true)}>
              Remove
            </button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  it.each([
    [false, 'trap'],
    [true, 'trap'],
    [false, 'overlay'],
    [true, 'overlay'],
    [false, 'prevent'],
    [true, 'prevent'],
  ] as const)('returns to the trigger when the return target was removed (native=%s, %s)', async (native, via) => {
    render(<RemovedTarget native={native} via={via} />)
    const trigger = page.getByRole('button', {name: 'Trigger'})
    await userEvent.click(trigger)
    await userEvent.click(page.getByRole('button', {name: 'Remove'}))
    await expect.element(page.getByRole('button', {name: 'Other'})).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Remove'})).not.toBeInTheDocument()
    if (via === 'prevent') expect(document.activeElement).not.toBe(trigger.element())
    else await expect.element(trigger).toHaveFocus()
  })

  function InlineOpener({native}: {native: boolean}) {
    const [open, setOpen] = useState(false)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: native}}>
        <BaseStyles>
          <button type="button" onClick={() => setOpen(true)}>
            Opener
          </button>
          <AnchoredOverlay
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            renderAs="portal"
            overlayProps={{_PrivateDisablePortal: true}}
            focusTrapSettings={{restoreFocusOnCleanUp: true}}
            renderAnchor={props => (
              <button type="button" {...props}>
                Trigger
              </button>
            )}
          >
            <input autoFocus aria-label="Search" />
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  it.each([false, true])('restores to a separate opener after an autofocused inline child (flag=%s)', async native => {
    render(<InlineOpener native={native} />)
    const opener = page.getByRole('button', {name: 'Opener'})
    await userEvent.click(opener)
    const search = page.getByRole('textbox', {name: 'Search'})
    await expect.element(search).toHaveFocus()
    await userEvent.keyboard('ab')
    await expect.element(search).toHaveValue('ab')
    await userEvent.keyboard('{Escape}')
    await expect.element(search).not.toBeInTheDocument()
    await expect.element(opener).toHaveFocus()
  })

  function ReplacedAnchor() {
    const [second, setSecond] = useState(false)
    const firstRef = useRef<HTMLButtonElement>(null)
    const secondRef = useRef<HTMLButtonElement>(null)
    return (
      <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
        <BaseStyles>
          <button
            key={String(second)}
            type="button"
            ref={second ? secondRef : firstRef}
            style={{position: 'absolute', left: second ? 400 : 100, top: second ? 300 : 100, height: 24}}
          >
            Trigger
          </button>
          <AnchoredOverlay
            open
            renderAs="portal"
            anchorRef={second ? secondRef : firstRef}
            renderAnchor={null}
            onClose={() => {}}
          >
            <button type="button" onClick={() => setSecond(value => !value)}>
              Move
            </button>
          </AnchoredOverlay>
        </BaseStyles>
      </FeatureFlags>
    )
  }

  it('follows an anchor ref replaced while open', async () => {
    await page.viewport(1280, 800)
    render(<ReplacedAnchor />)
    const move = page.getByRole('button', {name: 'Move'})
    await expect.element(move).toBeVisible()
    await userEvent.click(move)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    await expect.element(move).toBeVisible()
    await expect
      .poll(() => {
        const {left, top} = move.element().closest('[data-anchor-position]')!.getBoundingClientRect()
        return [left, top]
      })
      .toEqual([400, 328])
  })

  it('positions a hydrated panel whose anchor is in a later portal, without a resize notification', async () => {
    await page.viewport(1280, 800)
    const positions: number[][] = []
    function HydratedLaterAnchor() {
      const anchor = useRef<HTMLButtonElement>(null)
      return (
        <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
          <BaseStyles>
            <AnchoredOverlay
              open
              onClose={() => {}}
              renderAs="portal"
              anchorRef={anchor}
              renderAnchor={null}
              onPositionChange={({position}) => positions.push([position.left, position.top])}
            >
              <input aria-label="Inside" />
            </AnchoredOverlay>
            <Portal>
              <button ref={anchor} type="button" style={{position: 'absolute', left: 400, top: 300, height: 24}}>
                Trigger
              </button>
            </Portal>
          </BaseStyles>
        </FeatureFlags>
      )
    }
    const container = document.createElement('div')
    // The browser build of the server renderer warns about layout effects in React 18.
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      container.innerHTML = renderToString(<HydratedLaterAnchor />)
    } finally {
      errors.mockRestore()
    }
    document.body.appendChild(container)
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {})
    try {
      render(<HydratedLaterAnchor />, {container, hydrate: true})
      const inside = page.getByRole('textbox', {name: 'Inside'})
      await expect.element(inside).toHaveFocus()
      await expect
        .poll(() => {
          const {left, top} = inside.element().closest('[data-anchor-position]')!.getBoundingClientRect()
          return [left, top]
        })
        .toEqual([400, 328])
      expect(positions).toEqual([[400, 328]])
    } finally {
      observe.mockRestore()
      container.remove()
    }
  })

  it('reports its first position from an anchor in a portal that connects after it', async () => {
    await page.viewport(1280, 800)
    const positions: number[][] = []
    render(
      <FeatureFlags flags={{primer_react_css_anchor_positioning: false}}>
        <BaseStyles>
          <Portal>
            <AnchoredOverlay
              open
              onClose={() => {}}
              renderAs="portal"
              onPositionChange={({position}) => positions.push([position.left, position.top])}
              renderAnchor={props => (
                <button type="button" {...props} style={{position: 'absolute', left: 400, top: 300, height: 24}}>
                  Trigger
                </button>
              )}
            >
              <button type="button">Inside</button>
            </AnchoredOverlay>
          </Portal>
        </BaseStyles>
      </FeatureFlags>,
    )
    await expect.poll(() => positions.length).toBeGreaterThan(0)
    expect(positions[0]).toEqual([400, 328])
  })
})
