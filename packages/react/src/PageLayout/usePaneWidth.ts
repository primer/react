import React, {startTransition, useMemo} from 'react'
import {canUseDOM} from '../utils/environment'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import cssExports from './PageLayout.module.css'

// ----------------------------------------------------------------------------
// Types

type Measurement = `${number}px`

export type CustomWidthOptions = {
  min: Measurement
  default: Measurement
  max: Measurement
}

export type PaneWidth = 'small' | 'medium' | 'large'

/**
 * Width value for the pane - defines constraints and defaults only.
 * - `PaneWidth`: Preset size ('small' | 'medium' | 'large')
 * - `CustomWidthOptions`: Explicit min/default/max constraints
 */
export type PaneWidthValue = PaneWidth | CustomWidthOptions

export type UsePaneWidthOptions = {
  width: PaneWidthValue
  minWidth: number
  resizable: boolean
  /** localStorage key for persisting width. When undefined, localStorage is not used. */
  widthStorageKey?: string
  paneRef: React.RefObject<HTMLDivElement | null>
  handleRef: React.RefObject<HTMLDivElement | null>
  /**
   * @deprecated No longer used. Viewport resizes no longer toggle layout containment on the
   * content wrapper. Kept so existing callers continue to type-check.
   */
  contentWrapperRef?: React.RefObject<HTMLDivElement | null>
  /**
   * When true, custom max width values are capped to the viewport-based max.
   * This prevents overflow in non-wrapping flex layouts (e.g., Sidebar).
   * @default false
   */
  constrainToViewport?: boolean
  /** Callback fired when a resize operation ends (drag release or keyboard key up) */
  onResizeEnd?: (width: number) => void
  /** Current/controlled width value in pixels (used instead of internal state; default from `width` is still used for reset) */
  currentWidth?: number
  /**
   * Formats the `aria-valuetext` written during mount and viewport resize.
   * Should match the formatter passed to `DragHandle` so screen-reader output
   * stays consistent across drag, mount, and resize updates.
   * @default valueNow => `Pane width ${valueNow} pixels`
   */
  formatValueText?: (valueNow: number) => string
}

export type UsePaneWidthResult = {
  /** Current width for React state (used in ARIA attributes) */
  currentWidth: number
  /** Mutable ref tracking width during drag operations */
  currentWidthRef: React.MutableRefObject<number>
  /** Minimum allowed pane width */
  minPaneWidth: number
  /** Maximum allowed pane width (updates on viewport resize) */
  maxPaneWidth: number
  /** Calculate current max width constraint */
  getMaxPaneWidth: () => number
  /** Persist width to localStorage and sync React state */
  saveWidth: (value: number) => void
  /** Reset to default width */
  getDefaultWidth: () => number
}

// ----------------------------------------------------------------------------
// Constants

/**
 * Default value for --pane-max-width-diff CSS variable.
 * Imported from CSS to ensure JS fallback matches the CSS default.
 */
export const DEFAULT_MAX_WIDTH_DIFF = Number(cssExports.paneMaxWidthDiffDefault)

/**
 * Default value for --sidebar-max-width-diff CSS variable.
 * Unlike --pane-max-width-diff, this is constant across all viewport sizes.
 */
export const DEFAULT_SIDEBAR_MAX_WIDTH_DIFF = Number(cssExports.sidebarMaxWidthDiffDefault)

// Value for --pane-max-width-diff at/above the wide breakpoint.
const WIDE_MAX_WIDTH_DIFF = Number(cssExports.paneMaxWidthDiffWide)

// --pane-max-width-diff changes at this breakpoint in PageLayout.module.css.
const DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT = Number(cssExports.paneMaxWidthDiffBreakpoint)
/**
 * Default max pane width for SSR when viewport is unknown.
 * Updated to actual value in layout effect before paint.
 */
export const SSR_DEFAULT_MAX_WIDTH = 600

/**
 * Pixel increment for keyboard arrow key resizing.
 * @see https://github.com/github/accessibility/issues/5101#issuecomment-1822870655
 */
export const ARROW_KEY_STEP = 3

/** Default widths for preset size options */
export const defaultPaneWidth: Record<PaneWidth, number> = {small: 256, medium: 296, large: 320}

// ----------------------------------------------------------------------------
// Helper functions

export const isCustomWidthOptions = (width: PaneWidthValue): width is CustomWidthOptions => {
  return typeof width === 'object' && 'min' in width && 'default' in width && 'max' in width
}

export const isPaneWidth = (width: PaneWidthValue): width is PaneWidth => {
  return width === 'small' || width === 'medium' || width === 'large'
}

export const getDefaultPaneWidth = (w: PaneWidthValue): number => {
  if (isPaneWidth(w)) {
    return defaultPaneWidth[w]
  } else if (isCustomWidthOptions(w)) {
    return parseInt(w.default, 10)
  }
  return 0
}

/**
 * Derives the --pane-max-width-diff value from viewport width alone.
 * Avoids the expensive getComputedStyle call that forces a synchronous layout recalc.
 * The CSS only defines two breakpoint-dependent values, so a simple width check is equivalent.
 */
export function getMaxWidthDiffFromViewport(): number {
  if (!canUseDOM) return DEFAULT_MAX_WIDTH_DIFF
  return window.innerWidth >= DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT ? WIDE_MAX_WIDTH_DIFF : DEFAULT_MAX_WIDTH_DIFF
}

/**
 * Default formatter for the drag handle's `aria-valuetext`.
 * Kept in sync between the rendered attribute and drag-time DOM writes.
 */
export const defaultFormatValueText = (valueNow: number): string => `Pane width ${valueNow} pixels`

// Helper to update ARIA slider attributes via direct DOM manipulation
// This avoids re-renders when values change during drag or on viewport resize
export const updateAriaValues = (
  handle: HTMLElement | null,
  values: {current?: number; min?: number; max?: number},
  formatValueText?: (valueNow: number) => string,
) => {
  if (!handle) return
  const format = formatValueText ?? defaultFormatValueText
  if (values.min !== undefined) handle.setAttribute('aria-valuemin', String(values.min))
  if (values.max !== undefined) handle.setAttribute('aria-valuemax', String(values.max))
  if (values.current !== undefined) {
    handle.setAttribute('aria-valuenow', String(values.current))
    handle.setAttribute('aria-valuetext', format(values.current))
  }
}

const localStoragePersister = {
  save: (key: string, width: number) => {
    try {
      localStorage.setItem(key, width.toString())
    } catch {
      // Ignore write errors (private browsing, quota exceeded, etc.)
    }
  },
  get: (key: string): number | null => {
    try {
      const storedWidth = localStorage.getItem(key)
      if (storedWidth !== null) {
        const parsed = Number(storedWidth)
        if (!isNaN(parsed) && parsed > 0) {
          // Round to handle legacy float values from before Math.round was added to saveWidth
          return Math.round(parsed)
        }
      }
    } catch {
      // localStorage unavailable
    }
    return null
  },
}

// ----------------------------------------------------------------------------
// Hook

/**
 * Manages pane width state with storage persistence and viewport constraints.
 * Handles initialization from storage, clamping on viewport resize, and provides
 * functions to save and reset width.
 *
 * Storage behavior:
 * - When `resizable` is `true` and `onResizeEnd` is not provided: Uses localStorage
 * - When `onResizeEnd` is provided: Calls the callback instead of localStorage
 * - When `resizable` is `false` or `undefined`: Not resizable, no persistence
 */
export function usePaneWidth({
  width,
  minWidth,
  resizable,
  widthStorageKey,
  paneRef,
  handleRef,
  constrainToViewport = false,
  onResizeEnd,
  currentWidth: controlledWidth,
  formatValueText,
}: UsePaneWidthOptions): UsePaneWidthResult {
  // Derive constraints from width configuration
  const isCustomWidth = isCustomWidthOptions(width)
  const minPaneWidth = isCustomWidth ? parseInt(width.min, 10) : minWidth
  const customMaxWidth = isCustomWidth ? parseInt(width.max, 10) : null

  // Refs for stable callbacks - updated in layout effect below
  const widthStorageKeyRef = React.useRef(widthStorageKey)
  const onResizeEndRef = React.useRef(onResizeEnd)

  // Keep refs in sync with props for stable callbacks
  useIsomorphicLayoutEffect(() => {
    widthStorageKeyRef.current = widthStorageKey
    onResizeEndRef.current = onResizeEnd
  })
  // Cache the CSS variable value to avoid getComputedStyle during drag (causes layout thrashing)
  // Updated on mount and resize when breakpoints might change
  const maxWidthDiffRef = React.useRef(constrainToViewport ? DEFAULT_SIDEBAR_MAX_WIDTH_DIFF : DEFAULT_MAX_WIDTH_DIFF)

  // Calculate max width constraint - for custom widths this is capped to viewport bounds
  // when constrainToViewport is set (e.g., Sidebar), otherwise it uses the custom max directly.
  // For preset widths, max is always viewport-dependent.
  const getMaxPaneWidth = React.useCallback(() => {
    const viewportWidth = window.innerWidth
    const viewportMax =
      viewportWidth > 0 ? Math.max(minPaneWidth, viewportWidth - maxWidthDiffRef.current) : minPaneWidth
    if (customMaxWidth !== null) {
      return constrainToViewport ? Math.min(customMaxWidth, viewportMax) : customMaxWidth
    }
    return viewportMax
  }, [customMaxWidth, minPaneWidth, constrainToViewport])

  const defaultWidth = useMemo(() => getDefaultPaneWidth(width), [width])
  // --- State ---
  // Requested width for React renders. Viewport constraints do not change this value.
  // Priority order for initial width:
  // 1. currentWidth prop (controlled current value)
  // 2. localStorage (if onResizeEnd is not provided and resizable is true)
  // 3. defaultWidth (from width prop)
  const [currentWidthState, setCurrentWidthState] = React.useState(() => {
    // Check if controlled width value is provided
    if (typeof controlledWidth === 'number') {
      return controlledWidth
    }
    // Try localStorage if onResizeEnd is not provided (default persistence behavior)
    // Read directly here instead of via persister to satisfy react-hooks/refs lint rule
    const shouldUseLocalStorage = onResizeEnd === undefined && resizable === true && widthStorageKey !== undefined
    if (shouldUseLocalStorage) {
      const storedWidth = localStoragePersister.get(widthStorageKey)
      if (storedWidth !== null) {
        return storedWidth
      }
    }
    return defaultWidth
  })

  // Inline state sync when width prop or controlled width changes (avoids effect)
  // See: https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [prevDefaultWidth, setPrevDefaultWidth] = React.useState(defaultWidth)
  const [prevControlledWidth, setPrevControlledWidth] = React.useState(controlledWidth)

  // Handle controlled width changes
  const controlledWidthChanged = controlledWidth !== prevControlledWidth
  const defaultWidthChanged = defaultWidth !== prevDefaultWidth

  if (controlledWidthChanged) {
    setPrevControlledWidth(controlledWidth)
    if (typeof controlledWidth === 'number') {
      // New controlled width provided
      setCurrentWidthState(controlledWidth)
    } else if (prevControlledWidth !== undefined) {
      // Controlled width was removed, fall back to default
      setCurrentWidthState(defaultWidth)
    }
  }

  if (defaultWidthChanged) {
    setPrevDefaultWidth(defaultWidth)
    // Only sync defaultWidth to currentWidthState if there's no controlled width
    if (controlledWidth === undefined && !controlledWidthChanged) {
      setCurrentWidthState(defaultWidth)
    }
  }

  // Use controlled width if provided, otherwise use internal state
  const currentWidth = controlledWidth ?? currentWidthState

  // Mutable ref for drag operations - avoids re-renders on every pixel move
  const currentWidthRef = React.useRef(currentWidth)
  const requestedWidthRef = React.useRef(currentWidth)
  const lastSyncedWidthRef = React.useRef(currentWidth)
  // Max width for ARIA - SSR uses custom max or a sensible default, updated on mount
  const [maxPaneWidth, setMaxPaneWidth] = React.useState(() => customMaxWidth ?? SSR_DEFAULT_MAX_WIDTH)
  // Track last maxPaneWidth to skip redundant startTransition calls on resize (see #7801)
  const maxPaneWidthRef = React.useRef(maxPaneWidth)

  // Keep currentWidthRef in sync with state (ref is used during drag to avoid re-renders)
  useIsomorphicLayoutEffect(() => {
    requestedWidthRef.current = currentWidth
    currentWidthRef.current = resizable ? Math.min(currentWidth, getMaxPaneWidth()) : currentWidth
    lastSyncedWidthRef.current = currentWidthRef.current
  }, [currentWidth, getMaxPaneWidth, resizable])

  // --- Callbacks ---
  const getDefaultWidth = React.useCallback(() => getDefaultPaneWidth(width), [width])

  const saveWidth = React.useCallback(
    (value: number) => {
      // Round to integer — sub-pixel values are meaningless for persistence and ARIA
      const rounded = Math.round(value)
      currentWidthRef.current = rounded
      requestedWidthRef.current = rounded
      lastSyncedWidthRef.current = rounded
      // Visual update already done via inline styles - React state sync is non-urgent.
      // In controlled mode, this keeps internal state in sync as a fallback if
      // controlledWidth is later removed (component switches to uncontrolled).
      startTransition(() => {
        setCurrentWidthState(rounded)
      })

      // If onResizeEnd is provided, call it instead of any persistence
      if (onResizeEndRef.current) {
        try {
          onResizeEndRef.current(rounded)
        } catch {
          // Ignore errors from consumer callback
        }
        return
      }

      // Handle localStorage persistence when resizable === true, not controlled, and key is provided
      if (resizable && widthStorageKeyRef.current) {
        localStoragePersister.save(widthStorageKeyRef.current, rounded)
      }
    },
    [resizable],
  )

  // --- Effects ---
  // Stable ref to getMaxPaneWidth for use in resize handler without re-subscribing
  const getMaxPaneWidthRef = React.useRef(getMaxPaneWidth)
  useIsomorphicLayoutEffect(() => {
    getMaxPaneWidthRef.current = getMaxPaneWidth
  })

  // Stable ref to the value-text formatter so mount/resize ARIA writes use the
  // same formatter as DragHandle without re-subscribing the resize effect.
  const formatValueTextRef = React.useRef(formatValueText)
  useIsomorphicLayoutEffect(() => {
    formatValueTextRef.current = formatValueText
  })

  useIsomorphicLayoutEffect(() => {
    updateAriaValues(handleRef.current, {current: currentWidthRef.current}, formatValueTextRef.current)
  })

  // Update CSS variable, refs, and ARIA on mount and when the viewport width changes.
  useIsomorphicLayoutEffect(() => {
    if (!resizable) return

    const viewportState = {lastWidth: window.innerWidth}

    // Full sync of refs, ARIA, and state (debounced, runs when resize stops)
    const syncAll = () => {
      const currentViewportWidth = window.innerWidth

      // Only update the cached diff value if we crossed the breakpoint
      const crossedBreakpoint =
        (viewportState.lastWidth < DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT &&
          currentViewportWidth >= DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT) ||
        (viewportState.lastWidth >= DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT &&
          currentViewportWidth < DEFAULT_PANE_MAX_WIDTH_DIFF_BREAKPOINT)
      viewportState.lastWidth = currentViewportWidth

      if (crossedBreakpoint) {
        maxWidthDiffRef.current = getMaxWidthDiffFromViewport()
      }

      const actualMax = getMaxPaneWidthRef.current()

      // Update CSS variable for visual clamping (may already be set by throttled update)
      paneRef.current?.style.setProperty('--pane-max-width', `${actualMax}px`)

      // Preserve the requested width while the viewport temporarily constrains it.
      // A drag may have changed the live width since the last viewport sync.
      const isDragging = paneRef.current?.hasAttribute('data-dragging') ?? false
      if (isDragging || currentWidthRef.current !== lastSyncedWidthRef.current) {
        requestedWidthRef.current = currentWidthRef.current
      }
      const effectiveWidth = Math.min(requestedWidthRef.current, actualMax)
      const widthChanged = effectiveWidth !== currentWidthRef.current
      currentWidthRef.current = effectiveWidth
      lastSyncedWidthRef.current = effectiveWidth
      if (widthChanged || isDragging) paneRef.current?.style.setProperty('--pane-width', `${effectiveWidth}px`)

      // Update ARIA via DOM - cheap, no React re-render
      updateAriaValues(
        handleRef.current,
        {max: actualMax, current: currentWidthRef.current},
        formatValueTextRef.current,
      )

      // Only trigger React re-render if values actually changed.
      // startTransition doesn't bail out on same-value updates like normal setState,
      // so we guard explicitly to avoid unnecessary re-renders on every resize tick. (#7801)
      const maxChanged = actualMax !== maxPaneWidthRef.current
      if (maxChanged) {
        maxPaneWidthRef.current = actualMax
        startTransition(() => {
          setMaxPaneWidth(actualMax)
        })
      }
    }

    // Initial calculation on mount — use viewport-based lookup to avoid
    // getComputedStyle which forces a synchronous layout recalc on the
    // freshly-committed DOM tree (measured at ~614ms on large pages).
    maxWidthDiffRef.current = getMaxWidthDiffFromViewport()
    const initialMax = getMaxPaneWidthRef.current()
    maxPaneWidthRef.current = initialMax
    currentWidthRef.current = Math.min(currentWidthRef.current, initialMax)
    lastSyncedWidthRef.current = currentWidthRef.current
    paneRef.current?.style.setProperty('--pane-max-width', `${initialMax}px`)
    updateAriaValues(
      handleRef.current,
      {min: minPaneWidth, max: initialMax, current: currentWidthRef.current},
      formatValueTextRef.current,
    )
    // Sync React state via a transition so it doesn't force a synchronous
    // re-render before paint (i.e. a Profiler `nested-update`). The DOM and
    // ARIA values above are already correct; this state is only consumed by
    // the next React render of `aria-valuemax`. Same pattern as `syncAll`.
    startTransition(() => {
      setMaxPaneWidth(initialMax)
    })

    // For custom widths that aren't viewport-constrained, max is fixed - no need to listen to resize
    if (customMaxWidth !== null && !constrainToViewport) return

    // Throttle approach for window resize - provides immediate visual feedback for small DOMs
    // while still limiting update frequency
    const THROTTLE_MS = 16 // ~60fps
    const resizeState = {
      lastUpdateTime: 0,
      pendingUpdate: false,
      rafId: null as number | null,
      lastViewportWidth: window.innerWidth,
    }

    const handleResize = () => {
      // The max width only depends on the viewport width, so ignore height-only resizes
      // (mobile URL bar, on-screen keyboard). Reading before any DOM write keeps this read
      // from forcing an extra layout.
      const viewportWidth = window.innerWidth
      if (viewportWidth === resizeState.lastViewportWidth) return
      resizeState.lastViewportWidth = viewportWidth

      const now = Date.now()
      if (now - resizeState.lastUpdateTime >= THROTTLE_MS) {
        resizeState.lastUpdateTime = now
        syncAll()
      } else if (!resizeState.pendingUpdate) {
        resizeState.pendingUpdate = true
        resizeState.rafId = requestAnimationFrame(() => {
          resizeState.pendingUpdate = false
          resizeState.rafId = null
          resizeState.lastUpdateTime = Date.now()
          syncAll()
        })
      }
    }

    // eslint-disable-next-line github/prefer-observers -- Uses window resize events instead of ResizeObserver to avoid INP issues. ResizeObserver on document.documentElement fires on any content change (typing, etc), while window resize only fires on actual viewport changes.
    window.addEventListener('resize', handleResize)
    return () => {
      if (resizeState.rafId !== null) cancelAnimationFrame(resizeState.rafId)
      window.removeEventListener('resize', handleResize)
    }
  }, [resizable, customMaxWidth, constrainToViewport, minPaneWidth, paneRef, handleRef])

  return {
    currentWidth,
    currentWidthRef,
    minPaneWidth,
    maxPaneWidth,
    getMaxPaneWidth,
    saveWidth,
    getDefaultWidth,
  }
}
