import React from 'react'
import {focusTrap} from '@primer/behaviors'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'
import {useOutsideClickSubscription} from './useOnOutsideClick'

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
  const containerRef = useProvidedRefOrCreate(settings?.containerRef)
  const initialFocusRef = useProvidedRefOrCreate(settings?.initialFocusRef)
  const disabled = settings?.disabled ?? false
  const {returnFocusRef, restoreFocusOnCleanUp} = settings ?? {}
  const restoration = React.useRef({returnFocusRef, restoreFocusOnCleanUp})
  // A new target can arrive in the same commit that disables the trap.
  useLayoutEffect(() => {
    restoration.current = {returnFocusRef, restoreFocusOnCleanUp}
  }, [returnFocusRef, restoreFocusOnCleanUp])

  const releaseTrap = React.useRef<(() => void) | undefined>(undefined)
  const activation = React.useRef<{opener: Element | null} | null>(null)
  const subscribe = useOutsideClickSubscription({
    containerRef,
    onClickOutside: () => {
      if (settings?.allowOutsideClick) {
        activation.current = null
        releaseTrap.current?.()
      }
    },
  })

  // Capture before children can autofocus during the commit.
  const previousFocusedElement = !disabled && typeof document !== 'undefined' ? document.activeElement : null

  React.useEffect(
    () => {
      if (disabled || !(containerRef.current instanceof HTMLElement)) return

      activation.current ??= {opener: previousFocusedElement}
      const controller = focusTrap(containerRef.current, initialFocusRef.current ?? undefined)
      const unsubscribe = subscribe()
      releaseTrap.current = () => {
        releaseTrap.current = undefined
        unsubscribe()
        controller?.abort()
      }

      return () => releaseTrap.current?.()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [containerRef, initialFocusRef, disabled, subscribe, ...dependencies],
  )

  // Changing dependencies restarts the listeners, not the activation.
  React.useEffect(() => {
    if (disabled) return
    return () => {
      if (!activation.current) return
      const {opener} = activation.current
      activation.current = null
      const {returnFocusRef, restoreFocusOnCleanUp} = restoration.current
      if (returnFocusRef?.current) {
        returnFocusRef.current.focus()
      } else if (restoreFocusOnCleanUp && opener instanceof HTMLElement) {
        opener.focus()
      }
    }
  }, [disabled])

  return {containerRef, initialFocusRef}
}
