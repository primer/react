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

function focusOnOpen(target: HTMLElement | null | undefined, container: HTMLElement | null) {
  if (target) {
    if (!target.isConnected) return
    // `document.activeElement` is the host when the target is in a shadow root.
    const root = target.getRootNode() as Document | ShadowRoot
    const previous = root.activeElement
    target.focus()
    // A target that can't take focus, like a disabled button, would leave the keyboard outside.
    if (root.activeElement === target || root.activeElement !== previous) return
  }
  const first = container ? iterateFocusableElements(container).next().value : undefined
  if (first?.isConnected) first.focus()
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
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Portals attach after render, including controlled opens.
    if (!preventFocusOnOpen && !keepFocus) focusOnOpen(initialFocusRef?.current, container)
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
