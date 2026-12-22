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
import {useCommittedElements} from '../internal/hooks/useCommittedElements'
import {useOnOutsideClick} from '../hooks/useOnOutsideClick'
import {getFocusableChild, iterateFocusableElements} from '@primer/behaviors/utils'
import {useAnchoredPosition, useMergedRefs, useProvidedRefOrCreate} from '../hooks'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {useId} from '../hooks/useId'
import type {AnchorPosition, AnchorSide, PositionSettings} from '@primer/behaviors'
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
  // The panel unmounts in the commit that closes it, so it reads that commit's focus targets from here.
  const focusSettings = useRef<FocusSettings>({
    focusTrapSettings: panelProps.focusTrapSettings,
    overlayProps,
    anchorRef,
  })
  useLayoutEffect(() => {
    focusSettings.current = {focusTrapSettings: panelProps.focusTrapSettings, overlayProps, anchorRef}
  })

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
          focusSettings={focusSettings}
        />
      ) : null}
    </>
  )
}

type FocusSettings = Pick<AnchoredOverlayProps, 'focusTrapSettings' | 'overlayProps'> & {
  anchorRef: React.RefObject<HTMLElement | null>
}

interface AnchoredOverlayPanelProps
  extends Omit<AnchoredOverlayProps, 'renderAnchor' | 'anchorId' | 'open' | 'onOpen' | 'renderAs'> {
  focusSettings: React.MutableRefObject<FocusSettings>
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
  focusSettings,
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
  // measurement would be of detached elements, so the hook waits and measures after the portal attaches them.
  const missedMeasurement = useRef(false)
  const [attachedAfterMiss, setAttachedAfterMiss] = useState(0)
  const measuredOverlayRef = useMemo<React.RefObject<HTMLDivElement | null>>(
    () => ({
      get current() {
        const overlay = overlayRef.current
        const measurable = overlay?.isConnected && anchorRef.current?.isConnected ? overlay : null
        missedMeasurement.current = !!overlay && !measurable
        return measurable
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anchorRef, attachedAfterMiss],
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
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Reads the DOM after every portal attaches.
    if (missedMeasurement.current && overlayRef.current?.isConnected && anchorRef.current?.isConnected) {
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
  const [shownUnanchored, setShownUnanchored] = useState(false)
  if (placement === 'viewport' && visibility === 'visible' && !shownUnanchored) setShownUnanchored(true)
  else if (visibility === 'hidden' && shownUnanchored) setShownUnanchored(false)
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

  // Where focus was before opening. An autofocused child, or showing a popover, can take it before effects run.
  const [focusOnOpening] = useState(() => (typeof document === 'undefined' ? null : document.activeElement))
  const focusBeforeOpening = useRef<Element | null>(null)
  useLayoutEffect(() => {
    focusBeforeOpening.current = focusOnOpening
  }, [focusOnOpening])
  // A portal's refs can fire before its host is connected. Show the popover before focus effects run.
  const showConnectedPopover = () => {
    const panel = overlayRef.current
    if (shouldRenderAsPopover && panel?.isConnected && !panel.matches(':popover-open')) panel.showPopover()
  }
  useLayoutEffect(() => {
    syncNativePosition()
    showConnectedPopover()
  })

  // A later sibling's ref may not have been attached yet in our layout effect, and an enclosing portal connects its
  // host after it. This runs before the trap below takes focus.
  useEffect(() => {
    if (!nativePosition.current) syncNativePosition()
    showConnectedPopover()
  })

  // The panel returns focus once, to the latest target. The trap's own return would use the settings it was enabled
  // with, and a trap disabled while the panel waits for a position would move focus out on opening.
  const parentTrapOwner = useContext(TrapOwnerContext)
  const [parentSettled, setParentSettled] = useState(() => !parentTrapOwner?.waiting())
  const trapEnabled = ready && !focusTrapSettings?.disabled && parentSettled
  const trapActive = useRef(false)
  // The outside mousedown that released the trap, unless a handler cancels it.
  const releasedBy = useRef<Event | null>(null)
  const restoreTarget = useRef<Element | null>(null)
  const trapContainerRef = focusTrapSettings?.containerRef ?? overlayRef
  // The trap follows the container element, not the ref object. Passing a new ref to the same element keeps the
  // activation and its release; replacing the element starts a new one.
  const latestTrapContainerRef = useRef(trapContainerRef)
  // Set while a nested panel's trap runs, so the trap can't start over it until that one stops.
  const deferred = useRef(false)
  // Starting on a replaced container, or after a nested panel had focus, whose items the focus zone may have made
  // untabbable.
  const retarget = useRef(false)
  const [trapElementRef] = useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() {
      return deferred.current ? null : latestTrapContainerRef.current.current
    },
  }))
  // Focus moved inside while the panel mounted, so its first activation restores to where focus was before.
  const focusBeforeActivation = () => {
    const focused = document.activeElement
    const opening = focusBeforeOpening.current
    focusBeforeOpening.current = null
    const panel = overlayRef.current
    return opening?.isConnected && panel?.contains(focused) && !panel.contains(opening) ? opening : focused
  }
  // The element the trap last started on. Undefined until the trap has been enabled, null while it waits for one.
  const trapElement = useRef<HTMLElement | null | undefined>(undefined)
  const [trapGeneration, setTrapGeneration] = useState(0)
  const [nestedTraps] = useState(() => new Set<NestedTrap>())
  // Known after a commit. Until then a nested panel rendering with this one waits for it.
  const containerMissing = useRef(false)
  const nestedTrapRunning = () => [...nestedTraps].some(nested => nested.running())
  // Only a trap this panel started. A container it shares can hold another panel's trap.
  const ownTrapRunning = () => {
    if (!trapEnabledRef.current || !(trapElement.current instanceof HTMLElement)) return false
    const state = trapElementRef.current?.getAttribute('data-focus-trap')
    return state === 'active' || state === 'suspended'
  }
  // Runs after every commit, since a ref doesn't rerender when its element changes. It only updates on a replacement.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    latestTrapContainerRef.current = trapContainerRef
    const element = trapContainerRef.current
    containerMissing.current = !(element instanceof HTMLElement)
    // A disabled trap ends any deferral, so its next activation records where focus was.
    if (!trapEnabled) deferred.current = false
    if (!(element instanceof HTMLElement)) {
      if (!trapEnabled) return
      // A running trap stops so focus is free, and starts again once a container attaches.
      if (trapElement.current) setTrapGeneration(generation => generation + 1)
      // An ancestor's ref attaches after this effect, before the trap starts. Keep the focus it would restore.
      else if (!trapActive.current && trapElement.current === undefined) restoreTarget.current = focusBeforeActivation()
      trapElement.current = null
      return
    }
    if (!trapEnabled) return
    // A container that attaches, is replaced or enabled again while a nested panel's trap runs waits for it to stop,
    // keeping that panel in control. The nested panel's stop starts it.
    if (nestedTrapRunning() && (trapElement.current !== element || !trapActive.current)) {
      if (trapActive.current && trapElement.current && releasedBy.current && !releasedBy.current.defaultPrevented) {
        restoreTarget.current = document.activeElement
      } else if (!trapActive.current && !deferred.current) restoreTarget.current = focusBeforeActivation()
      releasedBy.current = null
      deferred.current = true
      retarget.current = true
      trapElement.current = null
      return
    }
    deferred.current = false
    // Before the panel takes focus, like the trap's own record. The trap only starts with an attached container.
    if (!trapActive.current) {
      trapActive.current = true
      releasedBy.current = null
      restoreTarget.current = focusBeforeActivation()
      if (trapElement.current === null) setTrapGeneration(generation => generation + 1)
    } else if (trapElement.current !== element) {
      // A new activation. After a release, it restores to where focus went instead.
      if (releasedBy.current && !releasedBy.current.defaultPrevented) restoreTarget.current = document.activeElement
      releasedBy.current = null
      retarget.current = true
      setTrapGeneration(generation => generation + 1)
    }
    trapElement.current = element
  })
  const committedElement = useCommittedElements(() => {
    const {focusTrapSettings: trap, overlayProps: overlay, anchorRef: anchor} = focusSettings.current
    return [trap?.returnFocusRef, overlay?.returnFocusRef, anchor]
  })
  const trapReturnTarget = () => {
    const trap = focusSettings.current.focusTrapSettings
    if (!trapActive.current || (releasedBy.current && !releasedBy.current.defaultPrevented)) return
    const returnTarget = committedElement(trap?.returnFocusRef)
    if (returnTarget) return returnTarget
    const restore = restoreTarget.current
    if (trap?.restoreFocusOnCleanUp && restore instanceof HTMLElement && restore.isConnected) return restore
  }

  // On close, once. Overlay leaves this to the panel.
  const restoredOnClose = useRef(false)
  const restoreOnClose = () => {
    if (restoredOnClose.current) return
    restoredOnClose.current = true
    const {overlayProps: overlay, anchorRef: latestAnchorRef} = focusSettings.current
    const target =
      trapReturnTarget() ??
      (overlay?.preventFocusOnClose
        ? null
        : (committedElement(overlay?.returnFocusRef) ?? committedElement(latestAnchorRef)))
    target?.focus()
  }
  // Before the trap stops when its container has left the document: stopping it resumes an enclosing trap, which
  // would otherwise take focus while it is outside. A container that stays would keep focus, so that waits.
  useEffect(() => {
    // Re-armed on each setup, since StrictMode runs a simulated cleanup first.
    restoredOnClose.current = false
    return () => {
      if (!trapElement.current?.isConnected) restoreOnClose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFocusZone({
    containerRef: overlayRef,
    ...focusZoneSettings,
    disabled: !ready || focusZoneSettings?.disabled,
  })
  // The trap reads the target as it starts. A new ref object doesn't restart it, which would put it over a nested
  // panel's trap.
  // The overlay's target only when it focuses it, unless the trap names its own.
  const initialFocusTarget =
    focusTrapSettings?.initialFocusRef ?? (overlayProps?.preventFocusOnOpen ? undefined : overlayProps?.initialFocusRef)
  const latestInitialFocusRef = useRef(initialFocusTarget)
  useLayoutEffect(() => {
    latestInitialFocusRef.current = initialFocusTarget
  })
  const [trapInitialFocusRef] = useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() {
      return latestInitialFocusRef.current?.current ?? null
    },
  }))
  const rovingZone = !focusZoneSettings?.disabled && !focusZoneSettings?.activeDescendantFocus
  // A zone limited to tabbable elements doesn't show which ones it manages once it has made them untabbable.
  const retargetZone = rovingZone && !focusZoneSettings?.onlyTabbable
  const zoneFilter = focusZoneSettings?.focusableElementFilter
  const zoneRoot = focusZoneSettings?.containerRef ?? overlayRef
  // The focus zone keeps one current element, so a container that replaced it, or that a nested panel's focus left, may
  // have no tabbable item for the trap to focus. Give it the zone's first, as the zone would. Runs before the trap
  // starts.
  useEffect(() => {
    const element = trapElementRef.current
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Prepares the trap's start.
    if (!trapEnabled || !retargetZone || !retarget.current || !(element instanceof HTMLElement)) return
    retarget.current = false
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Only items the zone manages.
    if (zoneRoot.current?.contains(element) && !getFocusableChild(element)) {
      const items = [...iterateFocusableElements(element, {strict: true})]
      // Only an item the zone manages.
      items.find(item => zoneFilter?.(item) ?? true)?.setAttribute('tabindex', '0')
    }
  }, [trapGeneration, trapEnabled, retargetZone, zoneFilter, zoneRoot, trapElementRef])
  useFocusTrap(
    {
      containerRef: trapElementRef,
      initialFocusRef: trapInitialFocusRef,
      allowOutsideClick: focusTrapSettings?.allowOutsideClick,
      disabled: !trapEnabled,
    },
    [trapGeneration],
  )
  // The trap's settings when it last ran. It ran this commit when they changed, starting on the attached container.
  const trapRun = useRef<unknown[] | null>(null)
  const settled = useRef(false)
  const restartUnderEnclosingTrap = () => {
    const generation = trapGeneration
    queueMicrotask(() => {
      const element = trapElementRef.current
      const active = document.querySelector('[data-focus-trap="active"]')
      const enclosed =
        element?.getAttribute('data-focus-trap') === 'suspended' &&
        active &&
        !element.contains(active) &&
        trapOwner.anchors().some(anchor => anchor && active.contains(anchor))
      if (enclosed && trapEnabledRef.current) {
        setTrapGeneration(current => (current === generation ? current + 1 : current))
        return
      }
      settled.current = true
      for (const nested of trapOwner.nested) nested.start()
    })
  }
  const trapEnabledRef = useRef(trapEnabled)
  // Includes a trap that waits for a position or for its own parent, but not a panel its owner hides.
  const wantsTrapNow = !focusTrapSettings?.disabled && overlayProps?.visibility !== 'hidden'
  const wantsTrap = useRef(wantsTrapNow)
  useLayoutEffect(() => {
    trapEnabledRef.current = trapEnabled
    wantsTrap.current = wantsTrapNow
  })
  const parentOwnerRef = useRef(parentTrapOwner)
  const trapRunning = useRef(false)
  // A trap that stops while the panel stays open, after a commit or an outside click releases it, lets a parent that
  // waited for it start.
  const noteTrapStop = () => {
    const running = ownTrapRunning()
    if (!running && trapRunning.current) parentOwnerRef.current?.recheck()
    trapRunning.current = running
  }
  useLayoutEffect(() => {
    parentOwnerRef.current = parentTrapOwner
  })
  const [trapOwner] = useState<TrapOwner>(() => ({
    // Only a trap that can start holds its nested panels back. A missing container doesn't.
    waiting: () => wantsTrap.current && !settled.current && !containerMissing.current,
    nested: nestedTraps,
    anchors: () => [focusSettings.current.anchorRef.current, ...(parentOwnerRef.current?.anchors() ?? [])],
    running: () => ownTrapRunning() || nestedTrapRunning(),
    // The last nested trap stopped. Start this one if it waited for that. A panel whose own trap doesn't run, disabled
    // or without its container, passes it on.
    recheck: () => {
      if (nestedTrapRunning()) return
      const element = latestTrapContainerRef.current.current
      if (trapEnabledRef.current && trapElement.current === null && element instanceof HTMLElement) {
        deferred.current = false
        trapElement.current = element
        // The outside click that stopped the nested trap released this one too, as it would a running trap.
        if (releasedBy.current && !releasedBy.current.defaultPrevented) {
          parentOwnerRef.current?.recheck()
          return
        }
        trapActive.current = true
        releasedBy.current = null
        setTrapGeneration(generation => generation + 1)
      } else if (!ownTrapRunning()) parentOwnerRef.current?.recheck()
    },
  }))
  // Declared after the trap, so on unmount it stops before the parent checks again.
  useEffect(() => {
    if (!parentTrapOwner) return
    const nested: NestedTrap = {
      start: () => setParentSettled(true),
      running: trapOwner.running,
    }
    parentTrapOwner.nested.add(nested)
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-external-store-subscription -- A one-time signal.
    if (!parentTrapOwner.waiting()) nested.start()
    return () => {
      parentTrapOwner.nested.delete(nested)
      parentTrapOwner.recheck()
    }
  }, [parentTrapOwner, trapOwner])
  // A container whose ref attached after the layout effect above, such as a later sibling or an ancestor. If the trap
  // just ran, it has started on it, so record that. Otherwise start it, once. Another owner's trap doesn't count.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Records the element, so it only updates on an attachment.
  useEffect(() => {
    const run = [trapGeneration, trapEnabled]
    const started = !trapRun.current || run.some((value, index) => value !== trapRun.current![index])
    trapRun.current = run
    const element = latestTrapContainerRef.current.current
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Releases nested panels.
    if (!trapOwner.waiting()) for (const nested of trapOwner.nested) nested.start()
    noteTrapStop()
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Follows the trap's start.
    if (started && trapEnabled && element instanceof HTMLElement) {
      // An enclosing trap that mounted in the same commit, such as an open Dialog, starts after this one and suspends
      // it. Once those effects have run, start this one again so it stays on top. The panel may be portaled, so the
      // trap encloses it when it contains its anchor or a parent panel's. A sibling or nested trap that started later
      // stays active.
      restartUnderEnclosingTrap()
    }
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Follows the trap's start.
    if (!trapEnabled || trapElement.current !== null || !(element instanceof HTMLElement)) return
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Waits for a nested panel's trap.
    if (nestedTrapRunning()) return
    if (!trapActive.current) {
      trapActive.current = true
      releasedBy.current = null
    } else {
      if (releasedBy.current && !releasedBy.current.defaultPrevented) restoreTarget.current = document.activeElement
      releasedBy.current = null
    }
    trapElement.current = element
    const wasDeferred = deferred.current
    deferred.current = false
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Starts the trap it missed.
    if (!started || wasDeferred) setTrapGeneration(generation => generation + 1)
  })
  // Only an activation as the panel opens uses the focus from before. A later one restores to where focus is then.
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Ends the opening.
    if (ready) focusBeforeOpening.current = null
  }, [ready])
  // A trap that starts on content added after opening can focus it before the focus zone registers it. The zone then
  // resets its own current element to tabindex -1, leaving the trap without a tabbable target.
  const rovingTrap = trapEnabled && !focusZoneSettings?.disabled && !focusZoneSettings?.activeDescendantFocus
  useEffect(() => {
    const focused = document.activeElement
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Follows the trap's start.
    if (!trapGeneration || !rovingTrap || !(focused instanceof HTMLElement)) return
    if (!latestTrapContainerRef.current.current?.contains(focused) || focused.getAttribute('tabindex') === '-1') return
    queueMicrotask(() => {
      if (document.activeElement === focused && focused.getAttribute('tabindex') === '-1') {
        focused.setAttribute('tabindex', '0')
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only when the trap starts on a new container.
  }, [trapGeneration])
  // An allowed outside click releases the active trap, whoever handles it, unless the overlay ignores or cancels it.
  useOnOutsideClick({
    containerRef: trapContainerRef as React.RefObject<HTMLDivElement | null>,
    onClickOutside: event => {
      // After every handler, including the trap's own release.
      queueMicrotask(noteTrapStop)
      const {focusTrapSettings: trap, overlayProps: overlay, anchorRef: anchor} = focusSettings.current
      if (!trapActive.current || !trap?.allowOutsideClick) return
      const ignored = overlay?.ignoreClickRefs ?? [anchor]
      if (ignored.some(({current}) => current?.contains(event.target as Node))) return
      // Other handlers can still cancel it, so read it once they have run.
      if (!releasedBy.current || releasedBy.current.defaultPrevented) releasedBy.current = event
    },
  })

  // After the trap stops, for a container that is still in the document.
  useEffect(
    () => () => restoreOnClose(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Each stop ends the activation. Stopping it while open returns focus, as the trap does, unless the panel only
  // waits for a position. Runs after the trap stops.
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Mirrors the trap's disable.
    if (trapEnabled || !trapActive.current) return
    const target = focusTrapSettings?.disabled || overlayProps?.visibility === 'hidden' ? trapReturnTarget() : undefined
    trapActive.current = false
    trapElement.current = undefined
    restoreTarget.current = null
    target?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trapEnabled])

  const showXIcon = onClose && variant.narrow === 'fullscreen' && displayCloseButton
  const XButtonAriaLabelledBy = closeButtonProps['aria-labelledby']
  const XButtonAriaLabel = closeButtonProps['aria-label']

  const {
    className: overlayClassName,
    _PrivateDisablePortal,
    preventFocusOnOpen: overlayPreventsFocus,
    ...restOverlayProps
  } = overlayProps || {}

  return (
    <Overlay
      returnFocusRef={anchorRef}
      onClickOutside={onClickOutside}
      ignoreClickRefs={[anchorRef]}
      onEscape={onEscape}
      role="none"
      visibility={visibility}
      // A trap's own target supersedes the overlay's.
      preventFocusOnOpen={overlayPreventsFocus || (!!focusTrapSettings?.initialFocusRef && !focusTrapSettings.disabled)}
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
      {...(shouldRenderAsPopover ? {id: popoverId} : {})}
      preventFocusOnClose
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

      <TrapOwnerContext.Provider value={trapOwner}>{children}</TrapOwnerContext.Provider>
    </Overlay>
  )
}

// The panel whose content renders an overlay. A nested panel starts its trap once this one has settled on top of any
// enclosing trap that mounted with it, so the deepest is active and each one resumes in order as they close.
type TrapOwner = {
  waiting: () => boolean
  nested: Set<NestedTrap>
  // Its anchor and its parents', outermost last. Each panel may be portaled, so a trap encloses it through any of them.
  anchors: () => Array<HTMLElement | null>
  // Its own trap, or one nested further in, through panels without a trap.
  running: () => boolean
  recheck: () => void
}
type NestedTrap = {
  start: () => void
  running: () => boolean
}
const TrapOwnerContext = createContext<TrapOwner | null>(null)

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
