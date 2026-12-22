import type React from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type JSX,
} from 'react'
import type {OverlayProps} from '../Overlay'
import Overlay from '../Overlay'
import type {FocusTrapHookSettings} from '../hooks/useFocusTrap'
import {useFocusTrap} from '../hooks/useFocusTrap'
import type {FocusZoneHookSettings} from '../hooks/useFocusZone'
import {useFocusZone} from '../hooks/useFocusZone'
import {useAnchoredPosition, useMergedRefs, useProvidedRefOrCreate} from '../hooks'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {useId} from '../hooks/useId'
import type {AnchorPosition, AnchorSide, PositionSettings} from '@primer/behaviors'
import {getFocusableChild} from '@primer/behaviors/utils'
import {type ResponsiveValue} from '../hooks/useResponsiveValue'
import {IconButton, type IconButtonProps} from '../Button'
import {XIcon} from '@primer/octicons-react'
import classes from './AnchoredOverlay.module.css'
import {clsx} from 'clsx'
import {useFeatureFlag} from '../FeatureFlags'
import {widthMap} from '../Overlay/constants'
import {reactMajorVersion} from '../utils/environment'
import {animateOverlay} from '../internal/animateOverlay'
import {useIsClientRender} from '../internal/hooks/useIsClientRender'

interface AnchoredOverlayPropsWithAnchor {
  /**
   * A custom function component used to render the anchor element. When `renderAnchor` is `null`, `anchorRef` is required.
   */
  renderAnchor: <T extends Omit<React.HTMLAttributes<HTMLElement>, 'aria-label' | 'aria-labelledby'>>(
    props: T,
  ) => JSX.Element

  /**
   * An override to the internal ref spread on to the anchor and used to position the overlay. When `renderAnchor` is `null`, use it to position the overlay against an anchor rendered elsewhere.
   */
  anchorRef?: React.RefObject<HTMLElement | null>

  /**
   * An override to the internal id that is passed to the anchor.
   */
  anchorId?: string
}

interface AnchoredOverlayPropsWithoutAnchor {
  /**
   * A custom function component used to render the anchor element. When `renderAnchor` is `null`, `anchorRef` is required.
   */
  renderAnchor: null

  /**
   * An override to the internal ref spread on to the anchor and used to position the overlay. When `renderAnchor` is `null`, use it to position the overlay against an anchor rendered elsewhere.
   */
  anchorRef: React.RefObject<HTMLElement | null>
  /**
   * An override to the internal id that is passed to the anchor.
   */
  anchorId?: string
}

export type AnchoredOverlayWrapperAnchorProps =
  | Partial<AnchoredOverlayPropsWithAnchor>
  | AnchoredOverlayPropsWithoutAnchor

interface AnchoredOverlayBaseProps extends Pick<OverlayProps, 'height' | 'width'> {
  /**
   * Determines whether the overlay portion of the component should be shown or not.
   */
  open: boolean

  /**
   * A callback which is called whenever the overlay is currently closed and an "open gesture" is detected.
   */
  onOpen?: (gesture: 'anchor-click' | 'anchor-key-press', event?: React.KeyboardEvent<HTMLElement>) => unknown

  /**
   * A callback which is called whenever the overlay is currently open and a "close gesture" is detected.
   */
  onClose?: (gesture: 'anchor-click' | 'click-outside' | 'escape' | 'close') => unknown

  /**
   * Props to be spread on the internal `Overlay` component.
   */
  overlayProps?: Partial<OverlayProps>

  /**
   * Settings to apply to the focus trap on the internal `Overlay` component.
   */
  focusTrapSettings?: Partial<FocusTrapHookSettings>

  /**
   * Settings to apply to the focus zone on the internal `Overlay` component.
   */
  focusZoneSettings?: Partial<FocusZoneHookSettings>

  /**
   * Optional className to be added to the overlay component.
   */
  className?: string
  /**
   * When `false`, the overlay's width is capped so it fits within the viewport.
   *
   * @default true
   */
  preventOverflow?: boolean
  /**
   * If true, the overlay will attempt to prevent position shifting when sitting at the top of the anchor.
   *
   * @default false
   */
  pinPosition?: boolean
  /**
   * Sets the variant for narrow screen sizes. Use `{narrow: 'fullscreen'}` to show the overlay fullscreen on narrow viewports.
   *
   * @default {regular: 'anchored', narrow: 'anchored'}
   */
  variant?: ResponsiveValue<'anchored', 'anchored' | 'fullscreen'>
  /**
   * Called with the overlay's new position whenever it changes.
   */
  onPositionChange?: ({position}: {position: AnchorPosition}) => void
  /**
   * Displays a close button in the overlay when `variant.narrow` is `'fullscreen'` and `onClose` is provided.
   *
   * @default true
   */
  displayCloseButton?: boolean
  /**
   * Props to be spread on the close button in the overlay.
   *
   * @default {}
   */
  closeButtonProps?: Partial<IconButtonProps>
  /**
   * When `"popover"`, uses the Popover API only if the CSS anchor positioning feature flag is enabled
   * and the browser supports native CSS anchor positioning. Has no effect otherwise.
   *
   * @default 'portal'
   */
  renderAs?: 'portal' | 'popover'
  /**
   * Settings for CSS anchor positioning behavior when CSS anchor positioning is active.
   *
   * `fallbackStrategy` controls CSS fallback behavior:
   *
   * - `"default"`: use built-in CSS fallback rules.
   * - `"none"`: keep the requested side with no CSS fallbacks.
   * - `"opposite-side"`: only allow fallback to the opposite side.
   *
   * `disable`: When `true`, opts this overlay out of native CSS anchor positioning (and the Popover API)
   * even if `primer_react_css_anchor_positioning` is enabled and the browser supports it.
   */
  cssAnchorPositioningSettings?: {fallbackStrategy?: 'default' | 'none' | 'opposite-side'; disable?: boolean}
}

export type AnchoredOverlayProps = AnchoredOverlayBaseProps &
  (AnchoredOverlayPropsWithAnchor | AnchoredOverlayPropsWithoutAnchor) &
  Partial<Pick<PositionSettings, 'align' | 'side' | 'anchorOffset' | 'alignmentOffset' | 'displayInViewport'>>

const defaultVariant = {
  regular: 'anchored',
  narrow: 'anchored',
}

const defaultCloseButtonProps: Partial<IconButtonProps> = {}

// Panels sharing an external anchor share the anchor name the first one set. Remove it after the last closes.
const sharedAnchorNames = new WeakMap<HTMLElement, {name: string; users: number}>()

// Browser support is constant. Use the same non-popover markup on the server and during hydration.
const subscribe = () => () => {}
const getServerSnapshot = () => false
function supportsNativeCSSAnchorPositioning() {
  const {style, showPopover} = document.documentElement
  return (
    typeof showPopover === 'function' &&
    'anchorName' in style &&
    'positionTryFallbacks' in style &&
    'positionVisibility' in style
  )
}

// SelectPanel can position the same panel against the viewport across responsive changes.
export const InternalAnchoredOverlay: React.FC<
  React.PropsWithChildren<AnchoredOverlayProps & {positionedByViewport?: boolean}>
> = ({
  renderAnchor,
  anchorRef: externalAnchorRef,
  anchorId: externalAnchorId,
  open,
  onOpen,
  renderAs = 'portal',
  positionedByViewport,
  ...panelProps
}) => {
  const {
    onClose,
    overlayProps,
    cssAnchorPositioningSettings,
    side = overlayProps?.anchorSide ?? 'outside-bottom',
  } = panelProps
  const cssEligible =
    useFeatureFlag('primer_react_css_anchor_positioning') &&
    !cssAnchorPositioningSettings?.disable &&
    !overlayProps?.portalContainerName &&
    !positionedByViewport
  const cssAnchorPositioning = useSyncExternalStore(
    subscribe,
    cssEligible ? supportsNativeCSSAnchorPositioning : getServerSnapshot,
    getServerSnapshot,
  )
  const anchorRef = useProvidedRefOrCreate(externalAnchorRef)
  const anchorId = useId(externalAnchorId)
  const generatedId = useId()
  const popoverId = cssAnchorPositioning && renderAs === 'popover' ? (overlayProps?.id ?? generatedId) : undefined
  const popoverTargetProps =
    popoverId !== undefined ? (reactMajorVersion >= 19 ? {popoverTarget: popoverId} : {popovertarget: popoverId}) : {}
  // Reapply callback refs on parent renders, but not when only the panel's coordinates change.
  const forwardedRef = overlayProps?.ref

  const onAnchorKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (!event.defaultPrevented) {
        if (!open && ['ArrowDown', 'ArrowUp', ' ', 'Enter'].includes(event.key)) {
          onOpen?.('anchor-key-press', event)
          event.preventDefault()
        }
      }
    },
    [open, onOpen],
  )
  const onAnchorClick = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || event.button !== 0) {
        return
      }
      // Prevent the browser's native popovertarget toggle so React
      // stays the single source of truth for popover visibility.
      if (cssAnchorPositioning) {
        event.preventDefault()
      }
      if (!open) {
        onOpen?.('anchor-click')
      } else {
        onClose?.('anchor-click')
      }
    },
    [open, onOpen, onClose, cssAnchorPositioning],
  )

  return (
    <>
      {renderAnchor &&
        renderAnchor({
          ref: anchorRef,
          id: anchorId,
          'aria-haspopup': 'true',
          'aria-expanded': open,
          tabIndex: 0,
          onClick: onAnchorClick,
          onKeyDown: onAnchorKeyDown,
          ...popoverTargetProps,
        })}
      {open ? (
        <AnchoredOverlayPanel
          {...panelProps}
          side={side}
          placement={positionedByViewport ? 'viewport' : cssAnchorPositioning ? 'css' : 'js'}
          anchorRef={anchorRef}
          anchorName={`--anchored-overlay-anchor-${generatedId.replaceAll(':', '_')}`}
          popoverId={popoverId}
          forwardedRef={typeof forwardedRef === 'function' ? node => forwardedRef(node) : forwardedRef}
        />
      ) : null}
    </>
  )
}

interface AnchoredOverlayPanelProps
  extends Omit<AnchoredOverlayProps, 'renderAnchor' | 'anchorId' | 'open' | 'onOpen' | 'renderAs'> {
  anchorRef: React.RefObject<HTMLElement | null>
  anchorName: string
  side: AnchorSide
  placement: 'viewport' | 'css' | 'js'
  popoverId?: string
  forwardedRef?: OverlayProps['ref']
}

// Keep focus and placement work local to the open panel. Moving it must not rerender the trigger.
const AnchoredOverlayPanel: React.FC<React.PropsWithChildren<AnchoredOverlayPanelProps>> = ({
  anchorRef,
  anchorName,
  placement,
  popoverId,
  forwardedRef,
  children,
  onClose,
  height,
  width,
  overlayProps,
  focusTrapSettings,
  focusZoneSettings,
  side,
  align = 'start',
  alignmentOffset,
  anchorOffset,
  displayInViewport,
  className,
  pinPosition,
  variant = defaultVariant,
  preventOverflow = true,
  onPositionChange,
  displayCloseButton = true,
  closeButtonProps = defaultCloseButtonProps,
  cssAnchorPositioningSettings,
}) => {
  const shouldRenderAsPopover = popoverId !== undefined
  const cssAnchorPositioning = placement === 'css'
  const fallbackStrategy = cssAnchorPositioningSettings?.fallbackStrategy ?? 'default'
  const isClientRender = useIsClientRender()
  const [placementOnOpen] = useState(placement)
  const overlayRef = useRef<HTMLDivElement>(null)
  const mergedOverlayRef = useMergedRefs(overlayRef, forwardedRef)
  const openingHandledFor = useRef<HTMLElement | null>(null)
  const onClickOutside = useCallback(() => onClose?.('click-outside'), [onClose])
  const onEscape = useCallback(() => onClose?.('escape'), [onClose])

  const positionChange = (position: AnchorPosition | undefined) => {
    if (onPositionChange && position) {
      onPositionChange({position})
    }
  }

  // An enclosing portal can attach the anchor after this panel's layout effects. Until both are in the document a
  // measurement would be of detached elements, so the hook waits and measures after the portal attaches them. An
  // enclosing panel that is still to be positioned moves the anchor, so the hook waits for that too.
  const parentPanel = useContext(PanelContext)
  const missedMeasurement = useRef(false)
  // Once they had the chance to attach, an anchor that isn't in the document was removed. The panel stays shown.
  const portalsAttached = useRef(false)
  const [attachedAfterMiss, setAttachedAfterMiss] = useState(0)
  const measuredOverlayRef = useMemo<React.RefObject<HTMLDivElement | null>>(
    () => ({
      get current() {
        const overlay = overlayRef.current
        // A parent without an anchor is never positioned.
        if (parentPanel.waitingForPosition && parentPanel.getAnchors()[0]) return null
        const measurable =
          overlay?.isConnected && (portalsAttached.current || anchorRef.current?.isConnected) ? overlay : null
        missedMeasurement.current = !!overlay && !measurable
        return measurable
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anchorRef, attachedAfterMiss, parentPanel.waitingForPosition],
  )
  const {position: anchorPosition} = useAnchoredPosition({
    anchorElementRef: anchorRef,
    floatingElementRef: measuredOverlayRef,
    pinPosition: placement === 'js' && pinPosition,
    side,
    align,
    alignmentOffset,
    anchorOffset,
    displayInViewport,
    onPositionChange: onPositionChange && positionChange,
    // The portal has no node during hydration; position it when the client attaches it.
    enabled: isClientRender && (placement === 'js' || (placement === 'viewport' && !!onPositionChange)),
  })
  const position = placement === 'js' ? anchorPosition : undefined

  // A later portal in the same commit, e.g. the anchor's while hydrating, attaches after this panel's layout effects
  // read the ref. Its passive fallback may have run before positioning was enabled, so a new ref measures once.
  useEffect(() => {
    if (!isClientRender || !overlayRef.current?.isConnected) return
    portalsAttached.current = true
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Reads the DOM after every portal attaches.
    if (missedMeasurement.current && anchorRef.current) {
      missedMeasurement.current = false
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-adjust-state-on-prop-change -- Depends on the DOM, not props.
      setAttachedAfterMiss(count => count + 1)
    }
  }, [isClientRender, placement, anchorRef])

  // The hook only notifies after a repeated calculation, which can need a resize. Report the first one too.
  const notifiedPosition = useRef(false)
  useLayoutEffect(() => {
    if (anchorPosition && !notifiedPosition.current) {
      notifiedPosition.current = true
      positionChange(anchorPosition)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorPosition])

  // Only delay a new opening. Hiding a focused panel during a responsive change resets focus.
  const waitingForPosition = placementOnOpen === 'js' && placement === 'js' && !position
  const visibility = overlayProps?.visibility ?? (waitingForPosition ? 'hidden' : 'visible')
  const ready = isClientRender && visibility === 'visible'

  // Becoming anchored after being shown fullscreen or as a modal isn't an opening, so it doesn't slide.
  const [shownUnanchored, setShownUnanchored] = useState(placement === 'viewport' && visibility === 'visible')
  if (placement === 'viewport' && visibility === 'visible' && !shownUnanchored) setShownUnanchored(true)
  else if (visibility === 'hidden' && shownUnanchored) setShownUnanchored(false)

  // The settings a panel is shown with choose its initial focus. A trap that changes while open moves focus itself.
  const trapDisabled = !!focusTrapSettings?.disabled
  const trapInitialFocusRef = trapDisabled ? undefined : focusTrapSettings?.initialFocusRef
  const [opening, setOpening] = useState({visibility, trapDisabled, trapInitialFocusRef})
  if (opening.visibility !== visibility) setOpening({visibility, trapDisabled, trapInitialFocusRef})

  const nativePosition = useRef<{anchor: HTMLElement; panel: HTMLElement; disconnect: () => void} | null>(null)

  useLayoutEffect(() => {
    if (visibility === 'hidden') openingHandledFor.current = null
    return () => {
      nativePosition.current?.disconnect()
      nativePosition.current = null
    }
  }, [cssAnchorPositioning, shouldRenderAsPopover, visibility, anchorName, width, side, fallbackStrategy])

  function syncNativePosition() {
    if (!cssAnchorPositioning) return
    const panel = overlayRef.current
    const anchor = anchorRef.current
    const previous = nativePosition.current
    if (previous && (previous.anchor !== anchor || previous.panel !== panel)) {
      previous.disconnect()
      nativePosition.current = null
    }
    if (!anchor || !panel || nativePosition.current) return
    if (shownUnanchored) openingHandledFor.current = panel

    let shared = sharedAnchorNames.get(anchor)
    const name = anchor.style.getPropertyValue('anchor-name')
    if (shared && shared.name !== name) {
      sharedAnchorNames.delete(anchor)
      shared = undefined
    }
    if (!name) {
      anchor.style.setProperty('anchor-name', anchorName)
      shared = {name: anchorName, users: 0}
      sharedAnchorNames.set(anchor, shared)
    }
    if (shared) shared.users++
    panel.style.setProperty('position-anchor', name || anchorName)
    const fallbacks = getCSSAnchorPositionTryFallbacks(side, fallbackStrategy)
    if (fallbacks) panel.style.setProperty('position-try-fallbacks', fallbacks)

    let animation: Animation | undefined
    const frame = requestAnimationFrame(() => {
      panel.style.removeProperty('--anchored-overlay-top-override')
      const fallbackWidth = width ? parseInt(widthMap[width]) : parseInt(widthMap.small)
      const result = getDefaultPosition(anchor, panel, fallbackWidth)

      panel.setAttribute('data-align', result.horizontal)
      if (result.suggestedSide) {
        panel.setAttribute('data-side', result.suggestedSide)
      }

      const offset = result.horizontal === 'left' ? result.leftOffset : result.rightOffset
      panel.style.setProperty(`--anchored-overlay-anchor-offset-${result.horizontal}`, `${offset || 0}px`)

      // Set y-axis offset to prevent overflow if needed.
      const settledRect = panel.getBoundingClientRect()
      const overflowBottom = settledRect.bottom - window.innerHeight
      if (overflowBottom > 0) {
        const clampedTop = Math.max(0, settledRect.top - overflowBottom - 8)
        panel.style.setProperty('--anchored-overlay-top-override', `${clampedTop}px`)
      } else {
        panel.style.removeProperty('--anchored-overlay-top-override')
      }

      if (openingHandledFor.current !== panel && getComputedStyle(panel).visibility === 'visible') {
        // Repositioning must not replay an opening, even when its motion was skipped.
        openingHandledFor.current = panel
        // Measure after all placement writes (including CSS fallback flips), before applying a transform.
        const anchorSide = getResolvedAnchorSide(anchor.getBoundingClientRect(), panel.getBoundingClientRect())
        animation = animateOverlay(panel, anchorSide)
      }
    })

    nativePosition.current = {
      anchor,
      panel,
      disconnect() {
        cancelAnimationFrame(frame)
        animation?.cancel()
        if (shared && --shared.users === 0 && sharedAnchorNames.get(anchor) === shared) {
          sharedAnchorNames.delete(anchor)
          if (anchor.style.getPropertyValue('anchor-name') === shared.name) anchor.style.removeProperty('anchor-name')
        }
        panel.style.removeProperty('position-anchor')
        panel.style.removeProperty('position-try-fallbacks')
        panel.removeAttribute('data-align')
        panel.style.removeProperty('--anchored-overlay-top-override')
      },
    }
  }

  // CSS can only anchor a popover to an element in a parent popover that entered the top layer first. Effects run in
  // children first, so a parent opening in the same commit may not be attached yet. Wait for it unless `force` is set.
  const showPopover = useCallback(
    (force: boolean): boolean => {
      const parentShown = parentPanel.showPopover(force)
      if (!shouldRenderAsPopover) return parentShown
      const panel = overlayRef.current
      if (!panel?.isConnected || !(parentShown || force)) return false
      if (!panel.matches(':popover-open')) panel.showPopover()
      return true
    },
    [parentPanel, shouldRenderAsPopover],
  )
  useLayoutEffect(() => {
    syncNativePosition()
    showPopover(false)
  })

  // A later sibling's ref may not have been attached yet in our layout effect, and an enclosing portal connects its
  // host after it.
  const finishAttaching = () => {
    if (!nativePosition.current) syncNativePosition()
    showPopover(true)
  }

  const showXIcon = onClose && variant.narrow === 'fullscreen' && displayCloseButton
  const XButtonAriaLabelledBy = closeButtonProps['aria-labelledby']
  const XButtonAriaLabel = closeButtonProps['aria-label']

  const {
    className: overlayClassName,
    _PrivateDisablePortal,
    preventFocusOnOpen: overlayPreventsFocus,
    ...restOverlayProps
  } = overlayProps || {}

  // A running trap's own target supersedes the overlay's. Without one, prefer what the Tab key can reach, as the trap
  // does. A focus zone also marks the item it chose that way.
  const initialFocusTarget = opening.trapInitialFocusRef ?? overlayProps?.initialFocusRef
  const initialFocusRef = useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return initialFocusTarget?.current ?? (overlayRef.current && getFocusableChild(overlayRef.current)) ?? null
      },
    }),
    [initialFocusTarget],
  )

  const getAnchors = useCallback(() => [anchorRef.current, ...parentPanel.getAnchors()], [anchorRef, parentPanel])
  const panelContext = useMemo(
    () => ({getAnchors, showPopover, waitingForPosition}),
    [getAnchors, showPopover, waitingForPosition],
  )

  return (
    <>
      <PassiveEffect effect={finishAttaching} />
      {ready ? <PanelFocusZone overlayRef={overlayRef} focusZoneSettings={focusZoneSettings} /> : null}
      <Overlay
        returnFocusRef={anchorRef}
        onClickOutside={onClickOutside}
        ignoreClickRefs={[anchorRef]}
        onEscape={onEscape}
        role="none"
        visibility={visibility}
        // A hidden panel can't take focus. With the trap disabled, only a target the overlay names does.
        preventFocusOnOpen={
          !ready || (overlayPreventsFocus ?? (opening.trapDisabled && !overlayProps?.initialFocusRef))
        }
        height={height}
        width={width}
        top={position?.top}
        left={position?.left}
        responsiveVariant={variant.narrow === 'fullscreen' ? 'fullscreen' : undefined}
        anchorSide={shownUnanchored ? undefined : position?.anchorSide}
        className={clsx(className, overlayClassName, cssAnchorPositioning ? classes.AnchoredOverlay : undefined)}
        preventOverflow={preventOverflow}
        data-component="AnchoredOverlay"
        _PrivateDisablePortal={_PrivateDisablePortal}
        {...(shouldRenderAsPopover ? {popover: 'manual'} : {})}
        {...restOverlayProps}
        initialFocusRef={initialFocusRef}
        {...(shouldRenderAsPopover ? {id: popoverId} : {})}
        ref={mergedOverlayRef}
        data-anchor-position={cssAnchorPositioning}
        data-side={cssAnchorPositioning ? side : position?.anchorSide}
      >
        {showXIcon ? (
          <div className={classes.ResponsiveCloseButtonContainer}>
            <IconButton
              {...(closeButtonProps as IconButtonProps)}
              data-component="AnchoredOverlay.CloseButton"
              type="button"
              variant="invisible"
              icon={XIcon}
              {...(XButtonAriaLabelledBy
                ? {'aria-labelledby': XButtonAriaLabelledBy, 'aria-label': undefined}
                : {'aria-label': XButtonAriaLabel ?? 'Close', 'aria-labelledby': undefined})}
              className={clsx(classes.ResponsiveCloseButton, closeButtonProps.className)}
              onClick={() => {
                onClose('close')
              }}
            />
          </div>
        ) : null}

        <PanelContext.Provider value={panelContext}>{children}</PanelContext.Provider>
      </Overlay>
      {ready ? (
        <PanelFocus
          overlayRef={overlayRef}
          getAnchors={getAnchors}
          initialFocusRef={overlayPreventsFocus ? undefined : overlayProps?.initialFocusRef}
          focusTrapSettings={focusTrapSettings}
        />
      ) : null}
    </>
  )
}

// Rendered before the Overlay, so a popover attached late is shown before the Overlay and its trap focus into it.
function PassiveEffect({effect}: {effect: () => void}) {
  useEffect(effect)
  return null
}

// Rendered before the Overlay, so the zone sees the Overlay's initial focus and can choose which of its items gets it.
function PanelFocusZone({
  overlayRef,
  focusZoneSettings,
}: {
  overlayRef: React.RefObject<HTMLElement | null>
  focusZoneSettings?: Partial<FocusZoneHookSettings>
}) {
  useFocusZone({containerRef: overlayRef, ...focusZoneSettings})
  return null
}

// Each panel may be portaled, so the DOM doesn't show which panels enclose it.
const PanelContext = createContext<{
  // The anchors of a panel and its parents. A trap encloses the panel through any of them.
  getAnchors: () => Array<HTMLElement | null>
  // Shows a popover after its parents. Returns whether they are all shown.
  showPopover: (force: boolean) => boolean
  // Whether the panel is hidden until it has a position, which will move the anchors inside it.
  waitingForPosition: boolean
}>({getAnchors: () => [], showPopover: () => true, waitingForPosition: false})

interface PanelFocusProps {
  overlayRef: React.RefObject<HTMLElement | null>
  getAnchors: () => Array<HTMLElement | null>
  initialFocusRef?: React.RefObject<HTMLElement | null>
  focusTrapSettings?: Partial<FocusTrapHookSettings>
}

// Rendered after the Overlay, so the trap's effects follow the Overlay's own focus handling on open and on close.
function PanelFocus({overlayRef, getAnchors, initialFocusRef, focusTrapSettings}: PanelFocusProps) {
  const [restarted, setRestarted] = useState(false)
  useFocusTrap(
    {
      containerRef: overlayRef,
      ...focusTrapSettings,
      initialFocusRef: focusTrapSettings?.initialFocusRef ?? initialFocusRef,
    },
    [restarted],
  )
  // An enclosing trap that mounts in the same commit, such as an open Dialog, starts after this one and suspends it.
  // Start this one again once those effects have run. A sibling or nested trap that started later stays on top.
  useEffect(() => {
    queueMicrotask(() => {
      const active = document.querySelector('[data-focus-trap="active"]')
      if (overlayRef.current?.getAttribute('data-focus-trap') !== 'suspended' || !active) return
      if (!overlayRef.current.contains(active) && getAnchors().some(anchor => anchor && active.contains(anchor))) {
        setRestarted(true)
      }
    })
  }, [overlayRef, getAnchors])
  return null
}

function getResolvedAnchorSide(anchor: DOMRect, overlay: DOMRect): AnchorSide | undefined {
  if (!anchor.width || !anchor.height || !overlay.width || !overlay.height) return

  const vertical =
    overlay.top >= anchor.bottom ? 'outside-bottom' : overlay.bottom <= anchor.top ? 'outside-top' : undefined
  const horizontal =
    overlay.left >= anchor.right ? 'outside-right' : overlay.right <= anchor.left ? 'outside-left' : undefined

  // Fullscreen/overlapping surfaces and diagonally separated rectangles have no unambiguous anchor side.
  if (vertical && horizontal) return
  return vertical ?? horizontal
}

function getDefaultPosition(
  anchorElement: HTMLElement,
  overlayElement: HTMLElement,
  fallbackWidth: number,
): {
  horizontal: 'left' | 'right'
  leftOffset?: number
  rightOffset?: number
  suggestedSide?: 'outside-left' | 'outside-right' | 'outside-bottom'
} {
  const anchorRect = anchorElement.getBoundingClientRect()
  const overlayRect = overlayElement.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  const margin = 8
  const overlayWidth = overlayRect.width || fallbackWidth
  const spaceLeft = anchorRect.left
  const spaceRight = vw - anchorRect.right
  const horizontal: 'left' | 'right' = spaceLeft > spaceRight ? 'left' : 'right'

  // Suggest a flip when the overlay is currently overflowing both axes:
  // prefer the side of the anchor with enough room, otherwise fall back to
  // outside-bottom and let the offsets keep it inside the viewport.
  const overflowsX = overlayRect.right > vw || overlayRect.left < 0
  const overflowsY = overlayRect.bottom > vh || overlayRect.top < 0
  let suggestedSide: 'outside-left' | 'outside-right' | 'outside-bottom' | undefined
  if (overflowsX && overflowsY) {
    if (spaceLeft >= overlayWidth + margin) {
      suggestedSide = 'outside-left'
    } else if (spaceRight >= overlayWidth + margin) {
      suggestedSide = 'outside-right'
    } else {
      suggestedSide = 'outside-bottom'
    }
  }

  // If the viewport is too narrow to fit the overlay on either side, calculate offsets to prevent overflow.
  let leftOffset: number | undefined
  let rightOffset: number | undefined

  if (spaceLeft < overlayWidth + margin && spaceRight < overlayWidth + margin) {
    leftOffset = Math.max(0, overlayWidth - anchorRect.right + margin)
    rightOffset = Math.max(0, anchorRect.left + overlayWidth - vw + margin)
  }

  return {horizontal, leftOffset, rightOffset, suggestedSide}
}

function getCSSAnchorPositionTryFallbacks(
  side: PositionSettings['side'],
  strategy: 'default' | 'none' | 'opposite-side',
): string | undefined {
  // Disable all CSS fallbacks (including those defined in the stylesheet).
  if (strategy === 'none') return 'none'

  // Restrict fallbacks to flipping to the opposite side along the relevant axis.
  if (strategy === 'opposite-side') {
    switch (side) {
      case 'outside-top':
      case 'outside-bottom':
      case 'inside-top':
      case 'inside-bottom':
        return 'flip-block'
      case 'outside-left':
      case 'outside-right':
      case 'inside-left':
      case 'inside-right':
        return 'flip-inline'
      default:
        return undefined
    }
  }

  // 'default': don't write an inline `position-try-fallbacks`, so the
  // stylesheet-defined fallback list on `.AnchoredOverlay` takes effect.
  return undefined
}

/**
 * An `AnchoredOverlay` provides an anchor that will open a floating overlay positioned relative to the anchor.
 * The overlay can be opened and navigated using keyboard or mouse.
 */
export const AnchoredOverlay: React.FC<React.PropsWithChildren<AnchoredOverlayProps>> = InternalAnchoredOverlay
AnchoredOverlay.displayName = 'AnchoredOverlay'
