import React from 'react'
import {focusTrap} from '@primer/behaviors'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'
import {useOnOutsideClick} from './useOnOutsideClick'

let focusRestorationTarget: HTMLElement | undefined

export function isRestoringFocusTo(element: Element): boolean {
  return focusRestorationTarget === element
}

export interface FocusTrapHookSettings {
  /**
   * Ref that will be used for the trapping container. If not provided, one will
   * be created by this hook and returned.
   */
  containerRef?: React.RefObject<HTMLElement | null>

  /**
   * Ref for the element that should receive focus when the focus trap is first enabled. If
   * not provided, one will be created by this hook and returned. Its use is optional.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>

  /**
   * Set to true to disable the focus trap and clean up listeners. Can be re-enabled at
   * any time.
   */
  disabled?: boolean

  /**
   * If true, when this focus trap is cleaned up, restore focus to the element that had
   * focus immediately before the focus trap was enabled. (Default: false)
   */
  restoreFocusOnCleanUp?: boolean

  /**
   * If passed, when this focus trap is cleaned up, restore focus to this element instead
   * of element with focus immediately before the focus trap was enabled.
   *
   * Overrides restoreFocusOnCleanUp
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>
  /**
   * If true, it should allow focus to escape the trap when clicking outside of the trap container and mark it as disabled.
   *
   * Overrides restoreFocusOnCleanUp and returnFocusRef
   */
  allowOutsideClick?: boolean
}

/**
 * Hook used to trap focus inside a container. Returns a ref that can be added to the container
 * that should trap focus.
 * @param settings {FocusTrapHookSettings}
 */
export function useFocusTrap(
  settings?: FocusTrapHookSettings,
  dependencies: React.DependencyList = [],
): {containerRef: React.RefObject<HTMLElement | null>; initialFocusRef: React.RefObject<HTMLElement | null>} {
  const [outsideClicked, setOutsideClicked] = React.useState(false)
  const containerRef = useProvidedRefOrCreate(settings?.containerRef)
  const initialFocusRef = useProvidedRefOrCreate(settings?.initialFocusRef)
  const disabled = settings?.disabled
  const abortController = React.useRef<AbortController>()
  const previousFocusedElement = React.useRef<Element | null>(null)

  // If we are enabling a focus trap and haven't already stored the previously focused element
  // go ahead an do that so we can restore later when the trap is disabled.
  // eslint-disable-next-line react-hooks/refs
  if (!previousFocusedElement.current && !disabled && typeof document !== 'undefined') {
    previousFocusedElement.current = document.activeElement
  }

  function getRestoreTarget() {
    if (settings?.allowOutsideClick && outsideClicked) return

    const explicitTarget = settings?.returnFocusRef?.current
    if (explicitTarget instanceof HTMLElement) {
      return {element: explicitTarget, clearPrevious: false}
    }

    const implicitTarget = previousFocusedElement.current
    if (settings?.restoreFocusOnCleanUp && implicitTarget instanceof HTMLElement) {
      return {element: implicitTarget, clearPrevious: true}
    }
  }

  function disableTrap() {
    const previousTarget = focusRestorationTarget
    focusRestorationTarget = getRestoreTarget()?.element
    try {
      // Aborting a nested trap can focus the parent trap before focus is restored below.
      abortController.current?.abort()
      const target = getRestoreTarget()
      if (target) {
        focusRestorationTarget = target.element
        target.element.focus()
        if (target.clearPrevious) previousFocusedElement.current = null
      }
    } finally {
      focusRestorationTarget = previousTarget
    }
  }

  React.useEffect(
    () => {
      if (containerRef.current instanceof HTMLElement) {
        if (!disabled) {
          // Strict Mode can clean up and re-enable the trap without a render.
          previousFocusedElement.current ??= containerRef.current.ownerDocument.activeElement
          abortController.current = focusTrap(containerRef.current, initialFocusRef.current ?? undefined)
          return () => {
            disableTrap()
          }
        } else {
          disableTrap()
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [containerRef, initialFocusRef, disabled, ...dependencies],
  )
  useOnOutsideClick({
    containerRef: containerRef as React.RefObject<HTMLDivElement>,
    onClickOutside: () => {
      setOutsideClicked(true)
      if (settings?.allowOutsideClick) {
        // eslint-disable-next-line react-hooks/immutability
        if (settings.returnFocusRef) settings.returnFocusRef = undefined
        settings.restoreFocusOnCleanUp = false
        abortController.current?.abort()
      }
    },
  })

  return {containerRef, initialFocusRef}
}
