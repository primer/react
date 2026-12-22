import type React from 'react'
import {useEffect, useRef} from 'react'
import {iterateFocusableElements} from '@primer/behaviors/utils'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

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
  useEffect(() => {
    const container = containerRef.current
    const target = preventFocusOnOpen
      ? undefined
      : (initialFocusRef?.current ?? (container ? iterateFocusableElements(container).next().value : undefined))
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Portals attach after render, including controlled opens.
    if (target?.isConnected) target.focus()
  }, [containerRef, initialFocusRef, preventFocusOnOpen])

  // Return focus only on close, to the latest target. Changing the target while open must not move focus.
  const latest = useRef({returnFocusRef, preventFocusOnClose, target: null as HTMLElement | null})
  useLayoutEffect(() => {
    // The latest ref's committed element, since the closing commit can detach it before cleanup runs. A new ref
    // starts from its own element, so a superseded target is never used.
    const previous = latest.current
    const target = returnFocusRef.current ?? (previous.returnFocusRef === returnFocusRef ? previous.target : null)
    latest.current = {returnFocusRef, preventFocusOnClose, target}
  })
  useEffect(
    () => () => {
      // The settings the closing render committed.
      const settings = latest.current
      if (!settings.preventFocusOnClose) (settings.returnFocusRef.current ?? settings.target)?.focus()
    },
    [],
  )
}
