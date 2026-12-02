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
  const savedSettings = React.useRef(settings)
  const [position, setPosition] = React.useState<AnchorPosition | undefined>(undefined)
  const previousHeight = React.useRef<number>()

  useLayoutEffect(() => {
    savedSettings.current = settings
  })

  const updatePosition = React.useCallback(() => {
    if (!enabled) {
      return
    }
    if (floatingElementRef.current instanceof Element && anchorElementRef.current instanceof Element) {
      const currentSettings = savedSettings.current
      const newPosition = getAnchoredPosition(floatingElementRef.current, anchorElementRef.current, currentSettings)
      const prevHeight = previousHeight.current
      setPosition(prev => {
        if (
          currentSettings?.pinPosition &&
          prev &&
          ['outside-top', 'inside-top'].includes(prev.anchorSide) &&
          (prev.anchorSide !== newPosition.anchorSide || prev.top < newPosition.top)
        ) {
          const anchorTop = anchorElementRef.current?.getBoundingClientRect().top ?? 0
          const elementStillFitsOnTop = anchorTop > (floatingElementRef.current?.clientHeight ?? 0)

          if (elementStillFitsOnTop && prevHeight && prevHeight > (floatingElementRef.current?.clientHeight ?? 0)) {
            requestAnimationFrame(() => {
              const element = floatingElementRef.current
              if (element instanceof HTMLElement) {
                element.style.height = `${prevHeight}px`
              }
            })
            return prev
          }
        }

        if (prev && prev.anchorSide === newPosition.anchorSide) {
          // if the position hasn't changed, don't update
          currentSettings?.onPositionChange?.(newPosition)
        }

        return newPosition
      })
    } else {
      setPosition(undefined)
      savedSettings.current?.onPositionChange?.(undefined)
    }
    previousHeight.current = floatingElementRef.current?.clientHeight
  }, [floatingElementRef, anchorElementRef, enabled])

  // Defer the first updatePosition to useEffect when the overlay is closed on
  // mount, avoiding paint-blocking cascading setState. If the overlay is already
  // open on mount, run synchronously in useLayoutEffect to prevent a flash.
  // After mount (including Suspense reappear), only call updatePosition when
  // both refs are attached — skipping closed overlays avoids unnecessary setState.
  const hasMountedRef = React.useRef(false)
  const positionDependencies = React.useRef<React.DependencyList | null>(null)
  useLayoutEffect(() => {
    const currentDependencies = [updatePosition, floatingElementRef.current, anchorElementRef.current, ...dependencies]
    if (
      positionDependencies.current &&
      currentDependencies.length === positionDependencies.current.length &&
      currentDependencies.every((dependency, index) => {
        return Object.is(dependency, positionDependencies.current?.[index])
      })
    ) {
      return
    }
    positionDependencies.current = currentDependencies
    if (floatingElementRef.current instanceof Element && anchorElementRef.current instanceof Element) {
      hasMountedRef.current = true
      updatePosition()
    }
  })

  useLayoutEffect(() => {
    return () => {
      positionDependencies.current = null
    }
  }, [])

  React.useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      updatePosition()
    }
  }, [updatePosition])

  useResizeObserver(updatePosition, undefined, [], enabled) // watches for changes in window size
  useResizeObserver(updatePosition, floatingElementRef as React.RefObject<HTMLElement | null>, [], enabled) // watches for changes in floating element size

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
  const scrollSubscription = React.useRef<{
    anchor: Element | null
    enabled: boolean
    updatePosition: typeof updatePosition
    disconnect?: () => void
  } | null>(null)

  // Recalculate position when any scrollable ancestor of the anchor scrolls.
  // Uses requestAnimationFrame to avoid layout thrashing during scroll.
  React.useEffect(() => {
    const anchorEl = anchorElementRef.current
    const previousSubscription = scrollSubscription.current
    if (
      previousSubscription?.anchor === anchorEl &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Reconcile external scroll listeners with the enabled setting.
      previousSubscription.enabled === enabled &&
      previousSubscription.updatePosition === updatePosition
    ) {
      return
    }
    previousSubscription?.disconnect?.()
    const subscription: NonNullable<typeof scrollSubscription.current> = {
      anchor: anchorEl,
      enabled,
      updatePosition,
    }
    scrollSubscription.current = subscription
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Disabled positioning must remove external scroll listeners.
    if (!enabled || !anchorEl) {
      return
    }

    const frame: {id: number | null} = {
      id: null,
    }
    const handleScroll = () => {
      if (frame.id !== null) {
        return
      }
      frame.id = requestAnimationFrame(() => {
        frame.id = null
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
      scrollAncestorsCacheRef.current = {
        anchor: anchorEl,
        scrollables,
      }
    }
    for (const scrollable of scrollables) {
      // eslint-disable-next-line github/prefer-observers -- IntersectionObserver cannot detect continuous scroll position changes needed for repositioning
      scrollable.addEventListener('scroll', handleScroll)
    }

    subscription.disconnect = () => {
      for (const scrollable of scrollables) {
        scrollable.removeEventListener('scroll', handleScroll)
      }
      if (frame.id !== null) {
        cancelAnimationFrame(frame.id)
      }
    }
  })

  React.useEffect(() => {
    return () => {
      scrollSubscription.current?.disconnect?.()
      scrollSubscription.current = null
    }
  }, [])

  return {
    floatingElementRef,
    anchorElementRef,
    position,
  }
}
