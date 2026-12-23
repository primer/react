import React from 'react'
import {getAnchoredPosition} from '@primer/behaviors'
import type {AnchorPosition, PositionSettings} from '@primer/behaviors'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'
import {useResizeObserver} from './useResizeObserver'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

/**
 * Returns all scrollable ancestor elements of the given element, plus the window.
 * An element is scrollable if its computed overflow/overflow-x/overflow-y is
 * 'auto', 'scroll', or 'overlay'.
 */
function getScrollableAncestors(element: Element): Array<Element | Window> {
  const scrollables: Array<Element | Window> = []
  let current = element.parentElement
  while (current) {
    const style = getComputedStyle(current)
    const overflowY = style.overflowY
    const overflowX = style.overflowX
    if (/auto|scroll|overlay/.test(overflowY) || /auto|scroll|overlay/.test(overflowX)) {
      scrollables.push(current)
    }
    current = current.parentElement
  }
  scrollables.push(window)
  return scrollables
}

// A position change and the notifications that the render applying it decided on, in order.
type PositionState = {position?: AnchorPosition; notifications?: PositionNotification[]}
type PositionNotification = {position: AnchorPosition}
// Shared, so that React bails out of rendering again while there is no position.
const noPosition: PositionState = {}

function viewportSize() {
  return `${window.innerWidth}x${window.innerHeight}`
}

export interface AnchoredPositionHookSettings extends Partial<PositionSettings> {
  floatingElementRef?: React.RefObject<Element | null>
  anchorElementRef?: React.RefObject<Element | null>
  pinPosition?: boolean
  onPositionChange?: (position: AnchorPosition | undefined) => void
  enabled?: boolean
}

/**
 * Calculates the top and left values for an absolutely-positioned floating element
 * to be anchored to some anchor element. Returns refs for the floating element
 * and the anchor element, along with the position.
 * @param settings Settings for calculating the anchored position.
 * @param dependencies Dependencies to determine when to re-calculate the position.
 * @returns An object of {top: number, left: number} to absolutely-position the
 * floating element.
 */
export function useAnchoredPosition(
  settings?: AnchoredPositionHookSettings,
  dependencies: React.DependencyList = [],
): {
  floatingElementRef: React.RefObject<Element | null>
  anchorElementRef: React.RefObject<Element | null>
  position: AnchorPosition | undefined
} {
  const floatingElementRef = useProvidedRefOrCreate(settings?.floatingElementRef)
  const anchorElementRef = useProvidedRefOrCreate(settings?.anchorElementRef)
  const enabled = settings?.enabled ?? true
  const savedOnPositionChange = React.useRef(settings?.onPositionChange)
  const [state, setState] = React.useState<PositionState>(noPosition)
  const position = state.position
  // The latest position computed by updatePosition, which can be ahead of rendered state.
  const positionRef = React.useRef<AnchorPosition | undefined>(undefined)
  // The state React last committed. Its position differs from positionRef while an update is pending, e.g. in a suspended
  // transition.
  const committedStateRef = React.useRef<PositionState>(state)
  // The committed state when a notification was last left to a state update, which later ones wait for. See updatePosition.
  const notifyingFromRef = React.useRef<PositionState | undefined>(undefined)
  const reportedNotificationsRef = React.useRef(new WeakSet<PositionNotification>())
  const prevHeightRef = React.useRef<{element: Element; height: number} | undefined>(undefined)
  // The viewport size when the position was last computed.
  const computedViewportRef = React.useRef<string | undefined>(undefined)

  // Insertion effects run before any layout effect, so a recompute from a descendant's layout effect already sees
  // this commit's position, callback and settings.
  React.useInsertionEffect(() => {
    committedStateRef.current = state
  }, [state])
  React.useInsertionEffect(() => {
    savedOnPositionChange.current = settings?.onPositionChange
  }, [settings?.onPositionChange])

  const topPositionChanged = (prevPosition: AnchorPosition | undefined, newPosition: AnchorPosition) => {
    return (
      prevPosition &&
      ['outside-top', 'inside-top'].includes(prevPosition.anchorSide) &&
      // either the anchor changed or the element is trying to shrink in height
      (prevPosition.anchorSide !== newPosition.anchorSide || prevPosition.top < newPosition.top)
    )
  }

  const pinFrameRef = React.useRef<number | undefined>(undefined)
  // A pending frame can outlive the render that scheduled it, so it repositions with the current settings.
  const latestUpdatePositionRef = React.useRef<(() => void) | undefined>(undefined)
  // The height a scheduled restore will apply, so further shrinks before the frame runs keep targeting it.
  const pendingRestoreRef = React.useRef<{element: Element; height: number} | undefined>(undefined)

  const cancelPinFrame = () => {
    if (pinFrameRef.current !== undefined) cancelAnimationFrame(pinFrameRef.current)
    pinFrameRef.current = undefined
    pendingRestoreRef.current = undefined
  }

  const updateElementHeight = (prevHeight: number | undefined, element: Element | null) => {
    const pending = pendingRestoreRef.current
    const targetHeight = pending && pending.element === element ? pending.height : prevHeight
    // if the element is trying to shrink in height, restore to old height to prevent it from jumping
    if (element && targetHeight && targetHeight > element.clientHeight) {
      cancelPinFrame()
      pendingRestoreRef.current = {element, height: targetHeight}
      pinFrameRef.current = requestAnimationFrame(() => {
        pinFrameRef.current = undefined
        pendingRestoreRef.current = undefined
        // The element may have been replaced or unmounted, or may have grown back, while the frame was pending.
        if (floatingElementRef.current === element && element.clientHeight < targetHeight) {
          ;(element as HTMLElement).style.height = `${targetHeight}px`
          // A constraint such as max-height can keep it shorter. Its size may not change, so no observer
          // fires, and the held position would leave a gap. Recording the actual height stops it holding again.
          if (element.clientHeight < targetHeight) {
            prevHeightRef.current = {element, height: element.clientHeight}
            latestUpdatePositionRef.current?.()
          }
        }
      })
      return true
    }
    return false
  }

  // Each floating element gets its own observer. A removed element's observer stays connected until it reports
  // the removal, which recomputes the position, as it did when the observer was only replaced on a later render.
  // An element removed before its observer first reported was never seen, so its observer stops at once.
  type FloatingObservation = {
    element: Element | null
    observer?: ResizeObserver
    retired: Set<ResizeObserver>
    reported: WeakSet<ResizeObserver>
  }
  const floatingObservationRef = React.useRef<FloatingObservation | undefined>(undefined)
  const observeFloatingElement = () => {
    const observation = floatingObservationRef.current
    const element = floatingElementRef.current
    if (!observation || observation.element === element) return
    const previous = observation.observer
    if (previous) {
      if (observation.element?.isConnected || !observation.reported.has(previous)) previous.disconnect()
      else {
        observation.retired.add(previous)
        // An element that was already zero-sized reports no removal, so stop once the next frame's observers have run.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (observation.retired.delete(previous)) previous.disconnect()
          }),
        )
      }
    }
    observation.element = element
    observation.observer = undefined
    if (!element) return
    const observer = new ResizeObserver(() => {
      observation.reported.add(observer)
      latestUpdatePositionRef.current?.()
      if (observation.retired.delete(observer)) observer.disconnect()
    })
    observer.observe(element)
    observation.observer = observer
  }

  // Reports the notifications of the render React committed, once each. A render React discards reports nothing.
  const reportCommittedNotifications = () => {
    const reported = reportedNotificationsRef.current
    for (const notification of committedStateRef.current.notifications ?? []) {
      if (reported.has(notification)) continue
      reported.add(notification)
      savedOnPositionChange.current?.(notification.position)
    }
  }

  const updatePosition = React.useCallback(
    () => {
      if (!enabled) return
      // Before this recompute's own notification, e.g. when a descendant's layout effect recomputes during the commit.
      reportCommittedNotifications()
      // A child can replace the floating element without rendering this component, so no commit re-targets it.
      observeFloatingElement()
      // A restore scheduled while pinned must not undo the height once pinning is turned off.
      if (!settings?.pinPosition) cancelPinFrame()
      // Captured before the ref is updated below: state updaters can run later, during render.
      // Ignored when it was measured on another element, e.g. the previous session of a reopened overlay.
      const prevMeasured = prevHeightRef.current
      const floatingElement = floatingElementRef.current
      const prevHeight = prevMeasured?.element === floatingElement ? prevMeasured.height : undefined
      // Once the element has grown back to the pending height, that target is stale and a later shrink must use the new measurement.
      const pending = pendingRestoreRef.current
      if (pending && pending.element === floatingElement && floatingElement.clientHeight >= pending.height) {
        cancelPinFrame()
      }
      if (floatingElementRef.current instanceof Element && anchorElementRef.current instanceof Element) {
        const newPosition = getAnchoredPosition(floatingElementRef.current, anchorElementRef.current, settings)
        computedViewportRef.current = viewportSize()
        // Side effects run here rather than in a state updater, which React may replay during a later render.
        const prev = positionRef.current
        const committed = committedStateRef.current
        let heldByPin = false
        // Pinning keeps what is on screen, so a flip above the anchor that has not been committed holds nothing.
        if (settings?.pinPosition && topPositionChanged(committed.position, newPosition)) {
          const anchorTop = anchorElementRef.current.getBoundingClientRect().top
          const elementStillFitsOnTop = anchorTop > floatingElementRef.current.clientHeight
          heldByPin = elementStillFitsOnTop && updateElementHeight(prevHeight, floatingElement)
        }

        if (!heldByPin) {
          const sameSide = (position?: AnchorPosition) => position?.anchorSide === newPosition.anchorSide
          // The same side is reported. When the side on screen differs from the side measured last, React may apply
          // this update after that uncommitted measurement, e.g. later in this frame, or before it, e.g. when a
          // suspended transition holds it back. The state React applies the update to decides then, and notifications
          // after it wait for that render to stay in order.
          if (notifyingFromRef.current === committed || (!sameSide(prev) && sameSide(committed.position))) {
            notifyingFromRef.current = committed
            positionRef.current = newPosition
            const notification: PositionNotification = {position: newPosition}
            const reported = reportedNotificationsRef.current
            setState(current => {
              const notifications = current.notifications?.filter(pending => !reported.has(pending)) ?? []
              if (sameSide(current.position)) notifications.push(notification)
              return {position: newPosition, notifications}
            })
          } else {
            if (sameSide(prev)) savedOnPositionChange.current?.(newPosition)

            // Keeping the previous object lets React bail out of re-rendering. Only safe once React has committed it:
            // otherwise this update would wait for the pending one, which a suspended transition can hold back.
            const unchanged =
              prev &&
              prev === committed.position &&
              prev.top === newPosition.top &&
              prev.left === newPosition.left &&
              prev.anchorSide === newPosition.anchorSide &&
              prev.anchorAlign === newPosition.anchorAlign
            if (!unchanged) {
              positionRef.current = newPosition
              setState({position: newPosition})
            }
          }
        }
      } else {
        positionRef.current = undefined
        setState(noPosition)
        savedOnPositionChange.current?.(undefined)
      }
      prevHeightRef.current = floatingElementRef.current
        ? {element: floatingElementRef.current, height: floatingElementRef.current.clientHeight}
        : undefined
    },
    // The primitive settings are listed instead of `settings` because callers pass inline objects.
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
    [
      floatingElementRef,
      anchorElementRef,
      enabled,
      settings?.side,
      settings?.align,
      settings?.anchorOffset,
      settings?.alignmentOffset,
      settings?.allowOutOfBounds,
      settings?.displayInViewport,
      settings?.pinPosition,
      // eslint-disable-next-line react-hooks/exhaustive-deps
      ...dependencies,
    ],
  )

  useLayoutEffect(reportCommittedNotifications)

  // Drops a pending height restoration when the hook is disabled or unmounts.
  React.useEffect(() => cancelPinFrame, [enabled])

  React.useInsertionEffect(() => {
    latestUpdatePositionRef.current = updatePosition
  }, [updatePosition])

  // Defer the first updatePosition to useEffect when the overlay is closed on
  // mount, avoiding paint-blocking cascading setState. If the overlay is already
  // open on mount, run synchronously in useLayoutEffect to prevent a flash.
  // After mount (including Suspense reappear), only call updatePosition when
  // both refs are attached — skipping closed overlays avoids unnecessary setState.
  // An anchor in a host that an enclosing layout effect has yet to attach has no position, so that waits for useEffect too.
  const hasMountedRef = React.useRef(false)
  useLayoutEffect(() => {
    if (
      enabled &&
      floatingElementRef.current instanceof Element &&
      anchorElementRef.current instanceof Element &&
      anchorElementRef.current.isConnected
    ) {
      hasMountedRef.current = true
      updatePosition()
    }
  }, [updatePosition, enabled, floatingElementRef, anchorElementRef])

  // While disabled nothing is measured, so the fallback stays available for an anchor that is attached late.
  React.useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (enabled && !hasMountedRef.current) {
      hasMountedRef.current = true
      updatePosition()
    }
  }, [updatePosition, enabled])

  // Watches for changes in window size. Its callback is only updated in a layout effect, so it calls the latest one.
  useResizeObserver(() => latestUpdatePositionRef.current?.(), undefined, [], enabled)

  // Watches for changes in floating element size. The ref still holds a replaced element during render, and an
  // unchanged position does not render again, so the observed element is checked after every commit and recompute.
  useLayoutEffect(() => {
    if (!enabled || typeof ResizeObserver !== 'function') return
    const observation: FloatingObservation = {element: null, retired: new Set(), reported: new WeakSet()}
    floatingObservationRef.current = observation
    return () => {
      floatingObservationRef.current = undefined
      for (const observer of [...observation.retired, observation.observer]) observer?.disconnect()
    }
  }, [enabled])
  useLayoutEffect(observeFloatingElement)

  // The document element only resizes with the viewport height when the page is as tall as the viewport,
  // so listen for window resizes to reposition on viewport changes.
  React.useEffect(() => {
    if (!enabled) return
    let scheduler: ResizeObserver | undefined
    // The latest settings, as an event dispatched from a layout effect can run before this effect sees new ones.
    const update = () => latestUpdatePositionRef.current?.()
    const handleResize = (event: Event) => {
      // A dispatched event is an explicit request that no observer reports.
      if (!event.isTrusted || typeof ResizeObserver !== 'function') {
        update()
        return
      }
      // A viewport change that resizes an observed element is also reported by its observer, before or after this
      // event. Recomputing for both would call onPositionChange twice, and the second call would report a side that
      // had just flipped. So recompute only if nothing has at this viewport size once this frame's observers have
      // reported. An observer created now reports its first size in the same frame, after the existing ones.
      if (scheduler || computedViewportRef.current === viewportSize()) return
      scheduler = new ResizeObserver(() => {
        scheduler?.disconnect()
        scheduler = undefined
        // Without both elements there is no position to update.
        if (!floatingElementRef.current || !anchorElementRef.current) return
        if (computedViewportRef.current !== viewportSize()) update()
      })
      scheduler.observe(document.documentElement)
    }
    // eslint-disable-next-line github/prefer-observers -- the observers do not fire for every viewport size change
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      scheduler?.disconnect()
    }
  }, [enabled, floatingElementRef, anchorElementRef])

  // Caches the scrollable-ancestor walk (which calls getComputedStyle on every
  // ancestor) keyed by the anchor element, so the scroll-listener effect below can
  // re-run on `updatePosition`/`enabled` changes without repeating the DOM walk when
  // the anchor is unchanged (the common case). This assumes the anchor is not
  // re-parented while it stays mounted — anchored overlays keep a stable anchor for
  // their lifetime, so a moved-but-same-identity anchor is not a supported case.
  const scrollAncestorsCacheRef = React.useRef<{anchor: Element | null; scrollables: Array<Element | Window>}>({
    anchor: null,
    scrollables: [],
  })

  // Recalculate position when any scrollable ancestor of the anchor scrolls.
  // Uses requestAnimationFrame to avoid layout thrashing during scroll.
  React.useEffect(() => {
    if (!enabled) return
    const anchorEl = anchorElementRef.current
    if (!anchorEl) return

    let rafId: number | null = null
    const handleScroll = () => {
      if (rafId !== null) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        updatePosition()
      })
    }

    // The set of scrollable ancestors depends on the anchor element and its
    // position in the DOM tree. Anchored overlays keep a stable, non-re-parented
    // anchor while mounted, so keying the cache on anchor identity lets us reuse
    // the walk when the anchor hasn't changed instead of re-running
    // getComputedStyle up the whole ancestor chain on every effect re-run.
    const cache = scrollAncestorsCacheRef.current
    let scrollables: Array<Element | Window>
    if (cache.anchor === anchorEl) {
      scrollables = cache.scrollables
    } else {
      scrollables = getScrollableAncestors(anchorEl)
      scrollAncestorsCacheRef.current = {anchor: anchorEl, scrollables}
    }
    for (const scrollable of scrollables) {
      // eslint-disable-next-line github/prefer-observers -- IntersectionObserver cannot detect continuous scroll position changes needed for repositioning
      scrollable.addEventListener('scroll', handleScroll)
    }

    return () => {
      for (const scrollable of scrollables) {
        scrollable.removeEventListener('scroll', handleScroll)
      }
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }
    }
  }, [anchorElementRef, updatePosition, enabled])

  return {
    floatingElementRef,
    anchorElementRef,
    position,
  }
}
