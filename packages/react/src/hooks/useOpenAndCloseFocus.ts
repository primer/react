import type React from 'react'
import {useEffect, useRef} from 'react'
import {iterateFocusableElements} from '@primer/behaviors/utils'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {useCommittedElements} from '../internal/hooks/useCommittedElements'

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
  const opened = useRef(false)
  useEffect(() => {
    const container = containerRef.current
    // A setting that changes while open, like a trap being disabled, must not take focus from inside.
    const keepFocus = opened.current && !!container?.contains(document.activeElement)
    opened.current = true
    const target =
      preventFocusOnOpen || keepFocus
        ? undefined
        : (initialFocusRef?.current ?? (container ? iterateFocusableElements(container).next().value : undefined))
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Portals attach after render, including controlled opens.
    if (target?.isConnected) target.focus()
  }, [containerRef, initialFocusRef, preventFocusOnOpen])

  // Return focus only on close, to the latest target. Changing the target while open must not move focus.
  const latest = useRef({returnFocusRef, preventFocusOnClose})
  useLayoutEffect(() => {
    latest.current = {returnFocusRef, preventFocusOnClose}
  })
  const committedElement = useCommittedElements(() => [returnFocusRef])
  useEffect(
    () => () => {
      // The settings the closing render committed.
      const settings = latest.current
      if (!settings.preventFocusOnClose) committedElement(settings.returnFocusRef)?.focus()
    },
    // Stable, so this only cleans up on unmount.
    [committedElement],
  )
}
