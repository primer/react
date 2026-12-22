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

// `document.activeElement` is the host when the node is in a shadow root.
const activeElementNear = (node: Node) => (node.getRootNode() as Document | ShadowRoot).activeElement ?? null

function focusOnOpen(target: HTMLElement | null | undefined, container: HTMLElement | null) {
  if (target) {
    const previous = target.isConnected ? activeElementNear(target) : null
    target.focus()
    if (!target.isConnected) return
    const active = activeElementNear(target)
    // A target that can't take focus, like a disabled button, would leave the keyboard outside.
    if (active === target || active !== previous || container?.contains(activeElementNear(container))) return
  }
  const first = container ? iterateFocusableElements(container).next().value : undefined
  first?.focus()
}

export function useOpenAndCloseFocus({
  initialFocusRef,
  returnFocusRef,
  containerRef,
  preventFocusOnOpen,
  preventFocusOnClose,
}: UseOpenAndCloseFocusSettings): void {
  const allowedFocus = useRef(false)
  useEffect(() => {
    const container = containerRef.current
    // A ref that changes while open must not take focus from inside. Lifting `preventFocusOnOpen` asks for focus.
    const keepFocus = allowedFocus.current && !!container?.contains(document.activeElement)
    allowedFocus.current = !preventFocusOnOpen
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
      // Strict mode runs this and opens again without a new ref.
      allowedFocus.current = false
      // The settings the closing render committed.
      const settings = latest.current
      if (!settings.preventFocusOnClose) committedElement(settings.returnFocusRef)?.focus()
    },
    // Stable, so this only cleans up on unmount.
    [committedElement],
  )
}
