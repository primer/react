import React, {
  Children,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ForwardRefExoticComponent,
} from 'react'
import {useId, useOnEscapePress, useMergedRefs} from '../hooks'
import {invariant} from '../utils/invariant'
import {warning} from '../utils/warning'
import {mergeProps} from '../utils/mergeProps'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {getAnchoredPosition} from '@primer/behaviors'
import type {AnchorSide, AnchorAlignment} from '@primer/behaviors'
import {isSupported, apply} from '@oddbird/popover-polyfill/fn'
import {clsx} from 'clsx'
import classes from './Tooltip.module.css'
import {getAccessibleKeybindingHintString, KeybindingHint, type KeybindingHintProps} from '../KeybindingHint'
import {usePlatform} from '../KeybindingHint/platform'
import VisuallyHidden from '../_VisuallyHidden'
import useSafeTimeout from '../hooks/useSafeTimeout'
import type {SlotMarker} from '../utils/types'
import {RenderPart} from '../internal/components/RenderPart'
import {
  getElementRef,
  getRenderElementProps,
  resolveRenderProp,
  type PartRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import {TooltipContext} from './TooltipContext'

export type TooltipDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

export type TooltipCancelableOpenChangeReason =
  | 'trigger-hover'
  | 'trigger-focus'
  | 'popup-hover'
  | 'escape'
  | 'touch-end'

export type TooltipNonCancelableOpenChangeReason = 'light-dismiss' | 'disabled'

export type TooltipOpenChangeReason = TooltipCancelableOpenChangeReason | TooltipNonCancelableOpenChangeReason

type TooltipOpenChangeSource =
  | {reason: TooltipCancelableOpenChangeReason; event: Event}
  | {reason: 'light-dismiss'; event: Event}
  | {reason: 'disabled'; event?: never}

export type TooltipOpenChange =
  | {
      open: boolean
      reason: TooltipCancelableOpenChangeReason
      event: Event
      cancel(): void
    }
  | {
      open: false
      reason: 'light-dismiss'
      event: Event
      cancel?: never
    }
  | {
      open: false
      reason: 'disabled'
      event?: never
      cancel?: never
    }

export type TooltipOpenChangeHandler = (change: TooltipOpenChange) => void

export interface TooltipRootProps {
  /**
   * Provides state and context for one `Tooltip.Trigger` and one `Tooltip.Popup`. Renders no DOM element and takes no `as`, `render`, or `ref`. Parts may be nested inside other components.
   */
  children: React.ReactNode
  /**
   * Sets the ID used to associate the parts after mount. Defaults to a generated ID unless supplied by `Tooltip.Popup`.
   */
  id?: string
  /**
   * Controls whether the popup is open. The popup stays hidden while disabled or empty.
   */
  open?: boolean
  /**
   * Initial open state when uncontrolled.
   *
   * @default false
   */
  defaultOpen?: boolean
  /**
   * Receives `{open, reason, event, cancel}` for cancelable transitions (`trigger-hover`, `trigger-focus`, `popup-hover`, `escape`, `touch-end`) and `{open: false, reason, event?}` without `cancel` when native `light-dismiss` or `disabled` closes the popup.
   */
  onOpenChange?: TooltipOpenChangeHandler
  /**
   * Delay before opening on hover: 50 ms for `short`, 400 ms for `medium`, or 1200 ms for `long`.
   *
   * @default 'short'
   */
  delay?: 'short' | 'medium' | 'long'
  /**
   * Uses the popup as the trigger's accessible label or supplementary description.
   *
   * @default 'description'
   */
  type?: 'label' | 'description'
  /**
   * Hides the popup and prevents opening without disabling the trigger or removing its accessible label or description.
   *
   * @default false
   */
  disabled?: boolean
}

export interface TooltipTriggerState {
  readonly open: boolean
}

export type TooltipTriggerRenderProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.RefCallback<HTMLElement>
  type?: 'button' | 'submit' | 'reset'
  'data-component'?: string
  'data-open'?: ''
}

interface TooltipTriggerOwnProps {
  /**
   * Content for the trigger, a `button` with `type="button"` by default. Props and ref go to that element, along with focus and hover behavior. A nonempty popup supplies `aria-describedby` or `aria-labelledby`; the trigger exposes `data-open` while open.
   */
  children?: React.ReactNode
}

export type TooltipTriggerProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  TooltipTriggerOwnProps,
  TooltipTriggerRenderProps,
  TooltipTriggerState,
  As
>

export type TooltipTriggerComponent = PolymorphicRenderComponent<
  'button',
  TooltipTriggerOwnProps,
  TooltipTriggerRenderProps,
  TooltipTriggerState
>

type TooltipTriggerInternalProps = React.HTMLAttributes<HTMLElement> & {
  as?: React.ElementType
  render?: PartRenderProp<TooltipTriggerRenderProps, TooltipTriggerState>
  children?: React.ReactNode
  type?: 'button' | 'submit' | 'reset'
}

export interface TooltipPopupState {
  readonly open: boolean
  readonly direction: TooltipDirection
}

export type TooltipPopupRenderProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.RefCallback<HTMLElement>
  'data-component'?: string
  'data-direction'?: TooltipDirection
  'data-open'?: ''
}

interface TooltipPopupOwnProps {
  /**
   * Non-interactive tooltip content. Defaults to a `span` with `aria-hidden`, and `role="tooltip"` for descriptions. Empty or whitespace-only content without a shortcut neither opens nor labels or describes the trigger.
   */
  children?: React.ReactNode
  /**
   * Overrides the generated accessible content ID when `Tooltip.Root` has no explicit ID. With a shortcut, the ID may be on an inner element.
   */
  id?: string
  /**
   * Preferred placement relative to the trigger. `data-direction` reflects the resolved placement; `data-open` is present while open.
   *
   * @default 's'
   */
  direction?: TooltipDirection
  /**
   * Shows a keyboard shortcut alongside the popup content. Multiple shortcuts are combined with "or".
   */
  keybindingHint?: KeybindingHintProps['keys'] | Array<KeybindingHintProps['keys']>
}

export type TooltipPopupProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  TooltipPopupOwnProps,
  TooltipPopupRenderProps,
  TooltipPopupState,
  As
>

export type TooltipPopupComponent = PolymorphicRenderComponent<
  'span',
  TooltipPopupOwnProps,
  TooltipPopupRenderProps,
  TooltipPopupState
>

type TooltipPopupInternalProps = React.HTMLAttributes<HTMLElement> & {
  as?: React.ElementType
  render?: PartRenderProp<TooltipPopupRenderProps, TooltipPopupState>
  direction?: TooltipDirection
  keybindingHint?: KeybindingHintProps['keys'] | Array<KeybindingHintProps['keys']>
  children?: React.ReactNode
  configured?: boolean
}

export type TooltipProps = React.PropsWithChildren<{
  /**
   * Preferred placement relative to the trigger.
   *
   * @default 's'
   */
  direction?: TooltipDirection
  /**
   * Use `<Tooltip text="…">` for plain text around one interactive child. The ref goes to the trigger; other DOM props go to the `span` popup. Without text or a shortcut, the tooltip does not open or label or describe its trigger. Use parts for shared triggers, custom content, or open-state control.
   */
  text: string
  /**
   * Whether the tooltip labels the trigger or provides a supplementary description.
   *
   * @default 'description'
   */
  type?: 'label' | 'description'
  /**
   * Keyboard shortcut to display alongside the text. An array shows alternatives joined with "or".
   */
  keybindingHint?: KeybindingHintProps['keys'] | Array<KeybindingHintProps['keys']>
  /**
   * Hover delay: 50 ms for `short`, 400 ms for `medium`, or 1200 ms for `long`.
   *
   * @default 'short'
   */
  delay?: 'short' | 'medium' | 'long'
  /**
   * Private API for use internally only. Prevents the tooltip from opening if `true`.
   *
   * Accessibility note: This prop should be used with caution. Only use when needing to
   * programmatically close the tooltip in response to a specific user action, such as
   * opening a menu, or content where the tooltip could overlap with interactive content.
   *
   * @default false
   */
  _privateDisableTooltip?: boolean
}> &
  React.HTMLAttributes<HTMLElement>

type TriggerPropsType = Pick<
  React.HTMLAttributes<HTMLElement>,
  | 'aria-describedby'
  | 'aria-labelledby'
  | 'onBlur'
  | 'onTouchEnd'
  | 'onFocus'
  | 'onMouseOverCapture'
  | 'onMouseLeave'
  | 'onTouchCancel'
> & {
  ref?: React.Ref<HTMLElement>
}

interface TooltipInternalContextValue {
  rootId: string
  hasRootId: boolean
  accessibleId?: string
  hasContent: boolean
  type: 'label' | 'description'
  isOpen: boolean
  calculatedDirection: TooltipDirection
  setTriggerEl: (el: HTMLElement | null) => void
  setPopupEl: (el: HTMLElement | null) => void
  registerPopup: (popup: PopupDetails) => void
  onTriggerFocus: (event: React.FocusEvent<HTMLElement>) => void
  onTriggerBlur: (event: React.FocusEvent<HTMLElement>) => void
  onTriggerMouseOverCapture: (event: React.MouseEvent<HTMLElement>) => void
  onTriggerMouseLeave: (event: React.MouseEvent<HTMLElement>) => void
  onTriggerTouchEnd: (event: React.TouchEvent<HTMLElement>) => void
  onPopupMouseEnter: (event: React.MouseEvent<HTMLElement>) => void
  onPopupMouseLeave: (event: React.MouseEvent<HTMLElement>) => void
}

const TooltipInternalContext = createContext<TooltipInternalContextValue | null>(null)

function useTooltipInternalContext(partName: string): TooltipInternalContextValue {
  const context = useContext(TooltipInternalContext)
  if (!context) throw new Error(`${partName} must be used within Tooltip.Root.`)
  return context
}

// map tooltip direction to anchoredPosition props
const directionToPosition: Record<TooltipDirection, {side: AnchorSide; align: AnchorAlignment}> = {
  nw: {side: 'outside-top', align: 'end'},
  n: {side: 'outside-top', align: 'center'},
  ne: {side: 'outside-top', align: 'start'},
  e: {side: 'outside-right', align: 'center'},
  se: {side: 'outside-bottom', align: 'start'},
  s: {side: 'outside-bottom', align: 'center'},
  sw: {side: 'outside-bottom', align: 'end'},
  w: {side: 'outside-left', align: 'center'},
}

// map anchoredPosition props to tooltip direction
const positionToDirection: Partial<Record<string, TooltipDirection>> = {
  'outside-top-end': 'nw',
  'outside-top-center': 'n',
  'outside-top-start': 'ne',
  'outside-right-center': 'e',
  'outside-bottom-start': 'se',
  'outside-bottom-center': 's',
  'outside-bottom-end': 'sw',
  'outside-left-center': 'w',
}

// The list is from GitHub's custom-axe-rules https://github.com/github/github/blob/master/app/assets/modules/github/axe-custom-rules.ts#L3
const interactiveElements = [
  'a[href]',
  'button:not([disabled])',
  'summary',
  'select',
  'input:not([type=hidden])',
  'textarea',
]

const interactivePopupSelector =
  'a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])'

// Map delay prop to actual time in ms
// For context on delay times, see https://github.com/github/primer/issues/3313#issuecomment-3336696699
const delayTimeMap = {
  short: 50,
  medium: 400,
  long: 1200,
}

const isInteractive = (element: HTMLElement) => {
  return (
    interactiveElements.some(selector => element.matches(selector)) ||
    (element.hasAttribute('role') && element.getAttribute('role') === 'button')
  )
}

const emptyKeybindingHints: Array<KeybindingHintProps['keys']> = []

function getKeybindingHints(keybindingHint: TooltipPopupOwnProps['keybindingHint']) {
  if (keybindingHint === undefined) return emptyKeybindingHints
  return (Array.isArray(keybindingHint) ? keybindingHint : [keybindingHint]).filter(hint => hint.trim().length > 0)
}

function hasPopupContent(children: React.ReactNode): boolean {
  if (Array.isArray(children)) return children.some(hasPopupContent)
  if (typeof children === 'string') return children.trim().length > 0
  return children !== null && children !== undefined && typeof children !== 'boolean'
}

function isInvalidSelectorError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof error.message === 'string' &&
      error.message.includes('not a valid selector'),
  )
}

function mergeAriaDescribedBy(
  tooltipId: string | undefined,
  ...existingValues: Array<string | undefined>
): string | undefined {
  const existingTokens = existingValues
    .filter((value): value is string => Boolean(value))
    .flatMap(value => value.trim().split(/\s+/))
    .filter(Boolean)

  if (tooltipId) {
    existingTokens.push(tooltipId)
  }

  const deduped = Array.from(new Set(existingTokens))
  return deduped.length > 0 ? deduped.join(' ') : undefined
}

function useTooltipTriggerValidation(
  triggerRef: React.RefObject<HTMLElement | null>,
  partTriggerEl: HTMLElement | null,
  type: 'label' | 'description',
) {
  useEffect(() => {
    const triggerEl = partTriggerEl ?? triggerRef.current
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!triggerEl) return
    const isInvalidTrigger = !(triggerEl instanceof HTMLElement)
    warning(
      isInvalidTrigger,
      'The `Tooltip` component expects its trigger ref to resolve to an HTML element. Ensure the trigger forwards its ref to a single interactive element instead of a React Fragment.',
    )
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (isInvalidTrigger) return

    const isTriggerInteractive = isInteractive(triggerEl)
    const triggerChildren = triggerEl.childNodes
    const hasInteractiveDescendant = Array.from(triggerChildren).some(child => {
      return (
        (child instanceof HTMLElement && isInteractive(child)) ||
        Array.from(child.childNodes).some(grandChild => grandChild instanceof HTMLElement && isInteractive(grandChild))
      )
    })
    invariant(
      isTriggerInteractive || hasInteractiveDescendant,
      'The `Tooltip` component expects a single React element that contains interactive content. Consider using a `<button>` or equivalent interactive element instead.',
    )

    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (type === 'label') {
      const hasAriaLabel = triggerEl.hasAttribute('aria-label')
      const hasAriaLabelInChildren = Array.from(triggerEl.childNodes).some(
        child => child instanceof HTMLElement && child.hasAttribute('aria-label'),
      )
      warning(
        hasAriaLabel || hasAriaLabelInChildren,
        'The label type `Tooltip` is going to be used here to label the trigger element. Please remove the aria-label from the trigger element.',
      )
    }
  }, [partTriggerEl, triggerRef, type])
}

interface PopupDetails {
  accessibleId: string | undefined
  direction: TooltipDirection
  hasContent: boolean
}

interface TooltipRootInternalProps extends TooltipRootProps {
  configuredContent?: boolean
  configuredDirection?: TooltipDirection
}

function TooltipRootImpl({
  children,
  id,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  delay = 'short',
  type = 'description',
  disabled = false,
  configuredContent,
  configuredDirection,
}: TooltipRootInternalProps) {
  const rootId = useId(id)
  const isConfigured = configuredContent !== undefined
  const [popup, setPopup] = useState<PopupDetails | null>(null)
  const [partTriggerEl, setPartTriggerEl] = useState<HTMLElement | null>(null)
  const [partPopupEl, setPartPopupEl] = useState<HTMLElement | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const popupRef = useRef<HTMLElement | null>(null)
  useTooltipTriggerValidation(triggerRef, partTriggerEl, type)
  const hasContent = configuredContent ?? (partPopupEl !== null && popup?.hasContent === true)
  const isControlled = controlledOpen !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen
  const visible = hasContent && !disabled && isOpen
  const [calculatedDirection, setCalculatedDirection] = useState<TooltipDirection>('s')

  const setTriggerEl = useCallback(
    (element: HTMLElement | null) => {
      triggerRef.current = element
      if (!isConfigured) setPartTriggerEl(element)
    },
    [isConfigured],
  )

  const setPopupEl = useCallback(
    (element: HTMLElement | null) => {
      popupRef.current = element
      if (!isConfigured) setPartPopupEl(element)
    },
    [isConfigured],
  )

  const registerPopup = useCallback((next: PopupDetails) => {
    setPopup(current =>
      current &&
      current.accessibleId === next.accessibleId &&
      current.direction === next.direction &&
      current.hasContent === next.hasContent
        ? current
        : next,
    )
  }, [])

  const openTimeoutRef = useRef<number | null>(null)
  const {safeSetTimeout, safeClearTimeout} = useSafeTimeout()

  const latestRef = useRef({
    isOpen,
    isControlled,
    disabled,
    hasContent,
    delay,
    onOpenChange,
  })
  const pendingOpenRef = useRef(isOpen)
  useIsomorphicLayoutEffect(() => {
    latestRef.current = {
      isOpen,
      isControlled,
      disabled,
      hasContent,
      delay,
      onOpenChange,
    }
    pendingOpenRef.current = isOpen
  })

  const syncingPopoverRef = useRef(false)
  const externallyClosedRef = useRef(false)
  const direction = configuredDirection ?? popup?.direction ?? 's'
  useIsomorphicLayoutEffect(() => {
    const popupEl = partPopupEl ?? popupRef.current
    const triggerEl = partTriggerEl ?? triggerRef.current
    if (!(popupEl instanceof HTMLElement)) return
    try {
      if (!popupEl.hasAttribute('popover')) {
        if (!isSupported()) apply()
        popupEl.setAttribute('popover', 'auto')
      }
      if (visible && popupEl.isConnected && triggerEl instanceof HTMLElement) {
        externallyClosedRef.current = false
        if (!popupEl.matches(':popover-open')) {
          syncingPopoverRef.current = true
          popupEl.showPopover()
          syncingPopoverRef.current = false
        }
        const updatePosition = () => {
          const {top, left, anchorAlign, anchorSide} = getAnchoredPosition(
            popupEl,
            triggerEl,
            directionToPosition[direction],
          )
          setCalculatedDirection(positionToDirection[`${anchorSide}-${anchorAlign}`] ?? direction)
          popupEl.style.setProperty('--tooltip-top', `${top}px`)
          popupEl.style.setProperty('--tooltip-left', `${left}px`)
        }
        const geometry = () => {
          const anchor = triggerEl.getBoundingClientRect()
          const popup = popupEl.getBoundingClientRect()
          const body = document.body.getBoundingClientRect()
          return [
            anchor.left,
            anchor.top,
            anchor.width,
            anchor.height,
            popup.width,
            popup.height,
            body.left,
            body.top,
            body.width,
            body.height,
            window.innerWidth,
            window.innerHeight,
          ]
        }
        updatePosition()
        let previousGeometry = geometry()
        let frame: number
        const checkPosition = () => {
          if (!popupEl.isConnected || !triggerEl.isConnected || !popupEl.matches(':popover-open')) return
          const nextGeometry = geometry()
          if (nextGeometry.some((value, index) => value !== previousGeometry[index])) {
            updatePosition()
            previousGeometry = nextGeometry
          }
          frame = requestAnimationFrame(checkPosition)
        }
        frame = requestAnimationFrame(checkPosition)
        return () => cancelAnimationFrame(frame)
      } else if (externallyClosedRef.current) {
        externallyClosedRef.current = false
      } else if (popupEl.matches(':popover-open')) {
        syncingPopoverRef.current = true
        popupEl.hidePopover()
        syncingPopoverRef.current = false
      }
    } catch (error) {
      syncingPopoverRef.current = false
      if (!isInvalidSelectorError(error)) {
        throw error
      }
    }
  }, [partPopupEl, partTriggerEl, visible, direction])

  const clearPendingOpenTimeout = useCallback(() => {
    if (openTimeoutRef.current !== null) {
      safeClearTimeout(openTimeoutRef.current)
      openTimeoutRef.current = null
    }
  }, [safeClearTimeout])

  const requestOpenChange = useCallback(
    (nextOpen: boolean, source: TooltipOpenChangeSource) => {
      if (!nextOpen) {
        clearPendingOpenTimeout()
      }
      const {
        isOpen: currentOpen,
        isControlled: controlled,
        disabled: isDisabled,
        hasContent: hasCurrentContent,
        onOpenChange: handler,
      } = latestRef.current
      if (nextOpen && (isDisabled || !hasCurrentContent || !popupRef.current?.isConnected)) return
      const effectiveOpen = controlled ? currentOpen : pendingOpenRef.current
      if (nextOpen === effectiveOpen) {
        return
      }
      if (source.reason === 'light-dismiss' || source.reason === 'disabled') {
        handler?.({open: false, ...source})
        if (!controlled) {
          pendingOpenRef.current = false
          setUncontrolledOpen(false)
        }
        return
      }
      const transition = {canceled: false}
      handler?.({
        open: nextOpen,
        ...source,
        cancel() {
          transition.canceled = true
        },
      })
      if (transition.canceled) {
        return
      }
      if (!controlled) {
        pendingOpenRef.current = nextOpen
        setUncontrolledOpen(nextOpen)
      }
    },
    [clearPendingOpenTimeout],
  )

  useIsomorphicLayoutEffect(() => {
    const popupEl = partPopupEl ?? popupRef.current
    if (!(popupEl instanceof HTMLElement)) return
    const handleBeforeToggle = (event: Event) => {
      if (syncingPopoverRef.current || !popupEl.isConnected || (event as ToggleEvent).newState !== 'closed') {
        return
      }
      externallyClosedRef.current = true
      requestOpenChange(false, {reason: 'light-dismiss', event})
    }
    popupEl.addEventListener('beforetoggle', handleBeforeToggle)
    return () => popupEl.removeEventListener('beforetoggle', handleBeforeToggle)
  }, [partPopupEl, requestOpenChange])

  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (disabled) {
      requestOpenChange(false, {reason: 'disabled'})
    }
  }, [disabled, requestOpenChange])

  const previousHasContent = useRef(hasContent)
  useIsomorphicLayoutEffect(() => {
    if (previousHasContent.current && !hasContent) {
      pendingOpenRef.current = false
      setUncontrolledOpen(false)
    }
    previousHasContent.current = hasContent
  }, [hasContent])

  useOnEscapePress(
    (event: KeyboardEvent) => {
      if (openTimeoutRef.current !== null) {
        clearPendingOpenTimeout()
      }
      const popupEl = popupRef.current
      if (!visible || !(popupEl instanceof HTMLElement)) return
      try {
        if (!popupEl.matches(':popover-open')) return
      } catch (error) {
        if (!isInvalidSelectorError(error)) throw error
        return
      }
      event.stopImmediatePropagation()
      event.preventDefault()
      requestOpenChange(false, {reason: 'escape', event})
    },
    [visible, clearPendingOpenTimeout, requestOpenChange],
  )

  const onTriggerFocus = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      let isFocusVisible = true
      try {
        if (!event.target.matches(':focus-visible')) {
          isFocusVisible = false
        }
      } catch {
        isFocusVisible = true
      }
      if (isFocusVisible) {
        requestOpenChange(true, {reason: 'trigger-focus', event: event.nativeEvent})
      }
    },
    [requestOpenChange],
  )

  const onTriggerBlur = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      requestOpenChange(false, {reason: 'trigger-focus', event: event.nativeEvent})
    },
    [requestOpenChange],
  )

  const onTriggerMouseOverCapture = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const effectiveOpen = latestRef.current.isControlled ? latestRef.current.isOpen : pendingOpenRef.current
      if (effectiveOpen || openTimeoutRef.current !== null) {
        return
      }
      const delayTime = delayTimeMap[latestRef.current.delay] || 50
      const nativeEvent = event.nativeEvent
      openTimeoutRef.current = safeSetTimeout(() => {
        if (openTimeoutRef.current === null) return
        openTimeoutRef.current = null
        requestOpenChange(true, {reason: 'trigger-hover', event: nativeEvent})
      }, delayTime)
    },
    [requestOpenChange, safeSetTimeout],
  )

  const onTriggerMouseLeave = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (event.relatedTarget instanceof Node && popupRef.current?.contains(event.relatedTarget)) return
      requestOpenChange(false, {reason: 'trigger-hover', event: event.nativeEvent})
    },
    [requestOpenChange],
  )

  const onTriggerTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLElement>) => {
      const nativeEvent = event.nativeEvent
      safeSetTimeout(() => requestOpenChange(false, {reason: 'touch-end', event: nativeEvent}), 10)
    },
    [requestOpenChange, safeSetTimeout],
  )

  const onPopupMouseEnter = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      requestOpenChange(true, {reason: 'popup-hover', event: event.nativeEvent})
    },
    [requestOpenChange],
  )

  const onPopupMouseLeave = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (event.relatedTarget instanceof Node && triggerRef.current?.contains(event.relatedTarget)) return
      requestOpenChange(false, {reason: 'popup-hover', event: event.nativeEvent})
    },
    [requestOpenChange],
  )

  const internalContextValue: TooltipInternalContextValue = {
    rootId,
    hasRootId: id !== undefined,
    accessibleId: configuredContent ? rootId : popup?.accessibleId,
    hasContent,
    type,
    isOpen: visible,
    calculatedDirection,
    setTriggerEl,
    setPopupEl,
    registerPopup,
    onTriggerFocus,
    onTriggerBlur,
    onTriggerMouseOverCapture,
    onTriggerMouseLeave,
    onTriggerTouchEnd,
    onPopupMouseEnter,
    onPopupMouseLeave,
  }

  return <TooltipInternalContext.Provider value={internalContextValue}>{children}</TooltipInternalContext.Provider>
}

export function TooltipRoot(props: TooltipRootProps) {
  return <TooltipRootImpl {...props} />
}

const TooltipTriggerImpl = React.forwardRef<HTMLElement, TooltipTriggerInternalProps>(
  ({as: Component = 'button', render, ...rest}, forwardedRef) => {
    const context = useTooltipInternalContext('Tooltip.Trigger')
    const accessibleId = context.hasContent ? context.accessibleId : undefined
    const resolvedRender = resolveRenderProp(render)
    // eslint-disable-next-line primer-local/element-type-check
    const renderElement = React.isValidElement(resolvedRender) ? resolvedRender : undefined
    const isNativeButton = renderElement ? renderElement.type === 'button' : !resolvedRender && Component === 'button'
    const mergedRef = useMergedRefs(context.setTriggerEl, forwardedRef)
    const triggerProps = mergeProps(
      {
        className: classes.Trigger,
        ...(isNativeButton ? {type: 'button' as const} : {}),
        ...(context.isOpen ? {'data-open': '' as const} : {}),
        ...(context.type === 'description' && accessibleId ? {'aria-describedby': accessibleId} : {}),
        ...(context.type === 'label' && accessibleId ? {'aria-labelledby': accessibleId} : {}),
        onFocus: context.onTriggerFocus,
        onBlur: context.onTriggerBlur,
        onMouseOverCapture: context.onTriggerMouseOverCapture,
        onMouseLeave: context.onTriggerMouseLeave,
        onTouchEnd: context.onTriggerTouchEnd,
      },
      rest,
    )

    return (
      <TooltipContext.Provider value={{tooltipId: accessibleId ?? context.rootId}}>
        <RenderPart<TooltipTriggerRenderProps, TooltipTriggerState>
          {...triggerProps}
          ref={mergedRef}
          partOptions={{
            name: 'Tooltip.Trigger',
            as: Component,
            render,
            state: {open: context.isOpen},
          }}
        />
      </TooltipContext.Provider>
    )
  },
)

const TooltipPopupImpl = React.forwardRef<HTMLElement, TooltipPopupInternalProps>(
  (
    {as: Component = 'span', render, direction = 's', keybindingHint, id, className, children, configured, ...rest},
    forwardedRef,
  ) => {
    const context = useTooltipInternalContext('Tooltip.Popup')
    const localPopupRef = useRef<HTMLElement | null>(null)
    const setPopupEl = context.setPopupEl
    const handlePopupRef = useCallback(
      (node: HTMLElement | null) => {
        localPopupRef.current = node
        setPopupEl(node)
      },
      [setPopupEl],
    )
    const mergedRef = useMergedRefs(handlePopupRef, forwardedRef)

    const resolvedRender = resolveRenderProp(render)
    // eslint-disable-next-line primer-local/element-type-check
    const renderElement = React.isValidElement(resolvedRender) ? resolvedRender : undefined
    const renderElementProps = getRenderElementProps(renderElement) as React.HTMLAttributes<HTMLElement> | undefined
    const baseChildren = renderElementProps && 'children' in renderElementProps ? renderElementProps.children : children
    const keybindingHints = getKeybindingHints(keybindingHint)
    const hasHints = keybindingHints.length > 0
    const hasTextBefore = hasHints && hasPopupContent(baseChildren)
    const hasAriaLabel =
      (renderElementProps && 'aria-label' in renderElementProps
        ? renderElementProps['aria-label']
        : rest['aria-label']) !== undefined
    const effectiveTooltipId = context.hasRootId ? context.rootId : (id ?? context.rootId)
    const hasInnerId = hasHints && !hasAriaLabel
    const innerId = renderElementProps?.id === effectiveTooltipId ? `${effectiveTooltipId}-content` : effectiveTooltipId
    const accessibleId = hasInnerId
      ? innerId
      : renderElementProps && 'id' in renderElementProps
        ? renderElementProps.id
        : effectiveTooltipId

    const {registerPopup} = context
    const syncPopup = useCallback(() => {
      if (configured) return
      const popup = localPopupRef.current
      const hasContent =
        hasHints ||
        (popup instanceof HTMLElement &&
          (Boolean(popup.textContent.trim()) || popup.querySelector('img[alt]:not([alt=""]), svg') !== null))
      registerPopup({accessibleId, direction, hasContent})
    }, [accessibleId, configured, direction, hasHints, registerPopup])

    useIsomorphicLayoutEffect(() => {
      syncPopup()
    }, [syncPopup, Component, baseChildren, render])

    useEffect(() => {
      const popup = localPopupRef.current

      if (configured || !(popup instanceof HTMLElement)) return
      warning(
        popup.matches(interactivePopupSelector) || popup.querySelector(interactivePopupSelector) !== null,
        'Tooltip.Popup must not contain interactive elements. Use Popover or AnchoredOverlay instead.',
      )
      const observer = new MutationObserver(() => syncPopup())
      observer.observe(popup, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['alt'],
      })
      return () => observer.disconnect()
    }, [baseChildren, configured, syncPopup, render, Component])

    const platform = usePlatform()
    const effectiveDirection = context.isOpen ? context.calculatedDirection : direction

    const popupContent = hasHints ? (
      <>
        <span id={hasInnerId ? innerId : undefined}>
          {baseChildren}
          {/* Chrome includes aria-hidden text inside aria-labelledby targets, which duplicates
                KeybindingHint symbols and VisuallyHidden names. Render only the accessible string here. */}
          <VisuallyHidden>
            ({keybindingHints.map(hint => getAccessibleKeybindingHintString(hint, platform)).join(' or ')})
          </VisuallyHidden>
        </span>
        <span
          className={clsx(
            classes.KeybindingHintContainer,
            hasTextBefore && classes.HasTextBefore,
            keybindingHints.length > 1 && classes.HasMultipleHints,
          )}
          aria-hidden
          data-component="Tooltip.KeybindingHintContainer"
        >
          {keybindingHints.map((hint, i) => (
            <React.Fragment key={`${i}-${hint}`}>
              {i > 0 && ' or '}
              <KeybindingHint keys={hint} format="condensed" variant="onEmphasis" size="small" />
            </React.Fragment>
          ))}
        </span>
      </>
    ) : (
      baseChildren
    )

    const role = context.type === 'description' ? 'tooltip' : undefined
    const popupProps = mergeProps(
      {
        className: classes.Tooltip,
        role,
        'aria-hidden': true as const,
        'data-direction': effectiveDirection,
        ...(!configured && context.isOpen ? {'data-open': '' as const} : {}),
        onMouseEnter: context.onPopupMouseEnter,
        onMouseLeave: context.onPopupMouseLeave,
        id: hasInnerId ? undefined : effectiveTooltipId,
      },
      {className, ...rest},
    )
    const effectiveRender =
      hasHints && renderElement
        ? // eslint-disable-next-line @eslint-react/no-clone-element
          React.cloneElement(renderElement, undefined, popupContent)
        : render

    return (
      <RenderPart<TooltipPopupRenderProps, TooltipPopupState>
        {...popupProps}
        {...(configured
          ? {
              role,
              'aria-hidden': true,
              onMouseEnter: context.onPopupMouseEnter,
              onMouseLeave: context.onPopupMouseLeave,
            }
          : {})}
        ref={mergedRef}
        partOptions={{
          name: 'Tooltip.Popup',
          dataComponent: configured ? 'Tooltip' : 'Tooltip.Popup',
          as: Component,
          render: effectiveRender,
          state: {open: context.isOpen, direction: effectiveDirection},
        }}
      >
        {popupContent}
      </RenderPart>
    )
  },
)

interface ConfiguredTooltipTriggerProps {
  child: React.ReactElement | undefined
  forwardedRef: React.ForwardedRef<HTMLElement>
}

function ConfiguredTooltipTrigger({child, forwardedRef}: ConfiguredTooltipTriggerProps) {
  const context = useTooltipInternalContext('Tooltip')
  const childRef = child ? getElementRef(child) : undefined
  const mergedTriggerRef = useMergedRefs(context.setTriggerEl, useMergedRefs(forwardedRef, childRef))

  if (!child) return null

  const childProps = child.props as React.HTMLAttributes<HTMLElement>
  const accessibleId = context.hasContent ? context.accessibleId : undefined
  const triggerProps = mergeProps(
    {
      onBlur: context.onTriggerBlur,
      onTouchEnd: context.onTriggerTouchEnd,
      onFocus: context.onTriggerFocus,
      onMouseOverCapture: context.onTriggerMouseOverCapture,
      onMouseLeave: context.onTriggerMouseLeave,
    },
    childProps,
  )

  return (
    <TooltipContext.Provider value={{tooltipId: accessibleId ?? context.rootId}}>
      {React.cloneElement(child as React.ReactElement<TriggerPropsType>, {
        ...triggerProps,
        ref: mergedTriggerRef,
        'aria-describedby':
          context.type === 'description' && accessibleId
            ? mergeAriaDescribedBy(accessibleId, childProps['aria-describedby'])
            : childProps['aria-describedby'],
        'aria-labelledby': context.type === 'label' && accessibleId ? accessibleId : childProps['aria-labelledby'],
      })}
    </TooltipContext.Provider>
  )
}

const TooltipComponent = React.forwardRef<HTMLElement, TooltipProps>(
  (
    {
      direction = 's',
      text,
      type = 'description',
      children,
      id,
      className,
      keybindingHint,
      delay = 'short',
      _privateDisableTooltip = false,
      ...rest
    }: TooltipProps,
    forwardedRef,
  ) => {
    const child = Children.only(children)
    const isFragmentTrigger = React.isValidElement(child) && child.type === React.Fragment
    warning(
      isFragmentTrigger,
      'The `Tooltip` component does not support a React Fragment as its trigger. Pass a single interactive element instead.',
    )

    if (isFragmentTrigger) return child

    const elementChild = React.isValidElement(child) ? child : undefined

    return (
      <TooltipRootImpl
        id={id}
        delay={delay}
        type={type}
        disabled={_privateDisableTooltip}
        configuredDirection={direction}
        configuredContent={
          (typeof text === 'string' && text.trim().length > 0) || getKeybindingHints(keybindingHint).length > 0
        }
      >
        <ConfiguredTooltipTrigger child={elementChild} forwardedRef={forwardedRef} />
        <TooltipPopupImpl
          direction={direction}
          className={className}
          keybindingHint={keybindingHint}
          {...rest}
          configured
        >
          {text}
        </TooltipPopupImpl>
      </TooltipRootImpl>
    )
  },
)

export const TooltipTrigger = TooltipTriggerImpl as unknown as TooltipTriggerComponent
export const TooltipPopup = TooltipPopupImpl as unknown as TooltipPopupComponent

TooltipComponent.displayName = 'Tooltip'
TooltipRoot.displayName = 'Tooltip.Root'
TooltipTrigger.displayName = 'Tooltip.Trigger'
TooltipPopup.displayName = 'Tooltip.Popup'

export const Tooltip: ForwardRefExoticComponent<
  React.PropsWithoutRef<TooltipProps> & React.RefAttributes<HTMLElement>
> &
  SlotMarker & {
    Root: React.FC<TooltipRootProps>
    Trigger: TooltipTriggerComponent
    Popup: TooltipPopupComponent
  } = Object.assign(TooltipComponent, {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Popup: TooltipPopup,
  __SLOT__: Symbol('Tooltip'),
})
