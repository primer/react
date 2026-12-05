import React from 'react'
import {focusTrap} from '@primer/behaviors'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'
import {useOnOutsideClick} from './useOnOutsideClick'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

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
  const outsideClicked = React.useRef(false)
  const containerRef = useProvidedRefOrCreate(settings?.containerRef)
  const initialFocusRef = useProvidedRefOrCreate(settings?.initialFocusRef)
  const disabled = settings?.disabled
  const abortController = React.useRef<AbortController>()
  const [initialFocusedElement] = React.useState(() => {
    if (disabled || typeof document === 'undefined') {
      return null
    }
    return document.activeElement
  })
  const previousFocusedElement = React.useRef<Element | null>(initialFocusedElement)
  const trapDependencies = React.useRef<React.DependencyList | null>(null)
  const restoreFocus = React.useRef<(() => void) | null>(null)

  // If we are enabling a focus trap and haven't already stored the previously focused element
  // go ahead an do that so we can restore later when the trap is disabled.
  useLayoutEffect(() => {
    if (!previousFocusedElement.current && !disabled) {
      previousFocusedElement.current = document.activeElement
    }
  }, [disabled])

  // This function removes the event listeners that enable the focus trap and restores focus
  // to the previously-focused element (if necessary).
  const disableTrap = React.useCallback(() => {
    abortController.current?.abort()
    const restore = restoreFocus.current
    restoreFocus.current = null
    restore?.()
  }, [])

  // Reconcile committed targets without restarting the trap on unrelated renders.
  React.useEffect(() => {
    // The initial focus target is only used when enabling the trap, not when its contents change.
    const currentDependencies = [containerRef.current, initialFocusRef, disabled, ...dependencies]
    if (
      trapDependencies.current &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Caller dependencies synchronize an external focus trap.
      currentDependencies.length === trapDependencies.current.length &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Keep the trap active when caller dependencies have not changed.
      currentDependencies.every((dependency, index) => {
        return Object.is(dependency, trapDependencies.current?.[index])
      })
    ) {
      return
    }

    if (trapDependencies.current) {
      disableTrap()
    }
    trapDependencies.current = currentDependencies
    if (containerRef.current instanceof HTMLElement) {
      const returnFocusRef = settings?.returnFocusRef
      const restoreFocusOnCleanUp = settings?.restoreFocusOnCleanUp
      restoreFocus.current = () => {
        if (outsideClicked.current) {
          return
        }
        if (returnFocusRef?.current instanceof HTMLElement) {
          returnFocusRef.current.focus()
          // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- This callback restores focus when the external trap is cleaned up.
        } else if (restoreFocusOnCleanUp && previousFocusedElement.current instanceof HTMLElement) {
          previousFocusedElement.current.focus()
          previousFocusedElement.current = null
        }
      }
      if (!disabled) {
        outsideClicked.current = false
        if (!previousFocusedElement.current) {
          previousFocusedElement.current = document.activeElement
        }
        abortController.current = focusTrap(containerRef.current, initialFocusRef.current ?? undefined)
      } else {
        disableTrap()
      }
    }
  })

  React.useEffect(() => {
    return () => {
      disableTrap()
      trapDependencies.current = null
    }
  }, [disableTrap])
  useOnOutsideClick({
    containerRef: containerRef as React.RefObject<HTMLDivElement>,
    onClickOutside: () => {
      if (settings?.allowOutsideClick) {
        outsideClicked.current = true
        abortController.current?.abort()
      }
    },
  })

  return {containerRef, initialFocusRef}
}
