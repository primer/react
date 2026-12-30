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
  const savedOnPositionChange = React.useRef(settings?.onPositionChange)
  const [position, setPosition] = React.useState<AnchorPosition | undefined>(undefined)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_, setPrevHeight] = React.useState<number | undefined>(undefined)
  const pinnedHeight = React.useRef<{element: HTMLElement; value: string; priority: string; applied: string} | null>(
    null,
  )
  const heightFrame = React.useRef<number | null>(null)

  const clearPinnedHeight = () => {
    if (heightFrame.current !== null) {
      cancelAnimationFrame(heightFrame.current)
      heightFrame.current = null
    }
    const pinned = pinnedHeight.current
    if (pinned && pinned.element.style.minHeight === pinned.applied) {
      pinned.element.style.setProperty('min-height', pinned.value, pinned.priority)
    }
    pinnedHeight.current = null
  }

  const topPositionChanged = (prevPosition: AnchorPosition | undefined, newPosition: AnchorPosition) => {
    return (
      prevPosition &&
      ['outside-top', 'inside-top'].includes(prevPosition.anchorSide) &&
      // either the anchor changed or the element is trying to shrink in height
      (prevPosition.anchorSide !== newPosition.anchorSide || prevPosition.top < newPosition.top)
    )
  }

  const updateElementHeight = () => {
    let heightUpdated = false
    setPrevHeight(prevHeight => {
      // if the element is trying to shrink in height, restore to old height to prevent it from jumping
      if (prevHeight && prevHeight > (floatingElementRef.current?.clientHeight ?? 0)) {
        const element = floatingElementRef.current
        if (!(element instanceof HTMLElement)) return prevHeight
        if (heightFrame.current !== null) cancelAnimationFrame(heightFrame.current)
        heightFrame.current = requestAnimationFrame(() => {
          heightFrame.current = null
          if (floatingElementRef.current !== element) return
          if (!pinnedHeight.current) {
            pinnedHeight.current = {
              element,
              value: element.style.getPropertyValue('min-height'),
              priority: element.style.getPropertyPriority('min-height'),
              applied: '',
            }
          }
          const value = `${prevHeight}px`
          element.style.minHeight = value
          pinnedHeight.current.applied = value
        })
        heightUpdated = true
      }
      return prevHeight
    })
    return heightUpdated
  }

  const updatePosition = React.useCallback(
    () => {
      if (!enabled) return
      if (floatingElementRef.current instanceof Element && anchorElementRef.current instanceof Element) {
        const newPosition = getAnchoredPosition(floatingElementRef.current, anchorElementRef.current, settings)
        setPosition(prev => {
          if (settings?.pinPosition && topPositionChanged(prev, newPosition)) {
            const anchorTop = anchorElementRef.current?.getBoundingClientRect().top ?? 0
            const elementStillFitsOnTop = anchorTop > (floatingElementRef.current?.clientHeight ?? 0)

            if (elementStillFitsOnTop && updateElementHeight()) {
              return prev
            }
          }

          if (!settings?.pinPosition || !['outside-top', 'inside-top'].includes(newPosition.anchorSide)) {
            if (pinnedHeight.current || heightFrame.current !== null) {
              if (heightFrame.current !== null) cancelAnimationFrame(heightFrame.current)
              heightFrame.current = requestAnimationFrame(clearPinnedHeight)
            }
          }

          if (prev && prev.anchorSide === newPosition.anchorSide) {
            // if the position hasn't changed, don't update
            savedOnPositionChange.current?.(newPosition)
          }

          return newPosition
        })
      } else {
        setPosition(undefined)
        savedOnPositionChange.current?.(undefined)
      }
      setPrevHeight(floatingElementRef.current?.clientHeight)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
    [floatingElementRef, anchorElementRef, enabled, settings?.pinPosition, ...dependencies],
  )

  useLayoutEffect(() => {
    return clearPinnedHeight
  }, [enabled, settings?.pinPosition, floatingElementRef])

  useLayoutEffect(() => {
    savedOnPositionChange.current = settings?.onPositionChange
  }, [settings?.onPositionChange])

  // Defer the first updatePosition to useEffect when the overlay is closed on
  // mount, avoiding paint-blocking cascading setState. If the overlay is already
  // open on mount, run synchronously in useLayoutEffect to prevent a flash.
  // After mount (including Suspense reappear), only call updatePosition when
  // both refs are attached — skipping closed overlays avoids unnecessary setState.
  const hasMountedRef = React.useRef(false)
  useLayoutEffect(() => {
    if (floatingElementRef.current instanceof Element && anchorElementRef.current instanceof Element) {
      hasMountedRef.current = true
      updatePosition()
    }
  }, [updatePosition, floatingElementRef, anchorElementRef])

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
