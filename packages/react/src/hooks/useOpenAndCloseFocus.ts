import type React from 'react'
import {useEffect} from 'react'
import {iterateFocusableElements} from '@primer/behaviors/utils'
import {useEffectCallback} from '../internal/hooks/useEffectCallback'

export type UseOpenAndCloseFocusSettings = {
  initialFocusRef?: React.RefObject<HTMLElement | null>
  containerRef: React.RefObject<HTMLElement | null>
  returnFocusRef: React.RefObject<HTMLElement | null>
  preventFocusOnOpen?: boolean
  preventFocusOnClose?: boolean
}

export function useOpenAndCloseFocus({
  initialFocusRef,
  returnFocusRef,
  containerRef,
  preventFocusOnOpen,
  preventFocusOnClose,
}: UseOpenAndCloseFocusSettings): void {
  const restoreFocus = useEffectCallback((originalTarget: HTMLElement | null) => {
    if (!preventFocusOnClose) {
      const target = returnFocusRef.current ?? originalTarget
      target?.focus()
    }
  })

  useEffect(() => {
    const container = containerRef.current
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Portals attach after render, including controlled opens.
    if (!preventFocusOnOpen && container?.isConnected) {
      const target = initialFocusRef?.current ?? iterateFocusableElements(container).next().value
      target?.focus()
    }
  }, [containerRef, initialFocusRef, preventFocusOnOpen])

  // Becoming visible or changing the initial target isn't a close.
  useEffect(() => {
    const returnFocusRefCurrent = returnFocusRef.current
    return function () {
      restoreFocus(returnFocusRefCurrent)
    }
  }, [returnFocusRef, restoreFocus])
}
