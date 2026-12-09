import type React from 'react'
import {useEffect} from 'react'

/**
 * Mirrors `:focus-within` onto the tree root as `data-focus-within`.
 *
 * WebKit clears and re-sets `:focus-within` up the ancestor chain on every focus move, so a
 * `:focus-within` rule on the root restyles every level line on each arrow key press. This
 * attribute only changes when focus enters or leaves the tree. It is written to the DOM
 * directly so the tree doesn't re-render.
 *
 * Removing a focused element from the DOM doesn't dispatch `focusout` in every engine, so while
 * focus is inside the tree we observe subtree removals (plus outside `focusin` on the document)
 * to resync `:focus-within`.
 */
export function useFocusWithinAttribute(containerRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const container: HTMLElement = root
    const ownerDocument = container.ownerDocument
    const state = {isFocused: false}

    const resync = () => {
      apply(container.matches(':focus-within'))
    }

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.removedNodes.length > 0) {
          resync()
          return
        }
      }
    })

    const onDocumentFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Node) || !container.contains(event.target)) {
        resync()
      }
    }

    function apply(focused: boolean) {
      if (focused === state.isFocused) return
      state.isFocused = focused
      container.toggleAttribute('data-focus-within', focused)
      if (focused) {
        observer.observe(container, {childList: true, subtree: true})
        ownerDocument.addEventListener('focusin', onDocumentFocusIn)
      } else {
        observer.disconnect()
        ownerDocument.removeEventListener('focusin', onDocumentFocusIn)
      }
    }

    const onFocusChange = (event: FocusEvent) => {
      const focused =
        event.type === 'focusin' || (event.relatedTarget instanceof Node && container.contains(event.relatedTarget))
      apply(focused)
    }

    resync()
    container.addEventListener('focusin', onFocusChange)
    container.addEventListener('focusout', onFocusChange)
    return () => {
      container.removeEventListener('focusin', onFocusChange)
      container.removeEventListener('focusout', onFocusChange)
      observer.disconnect()
      ownerDocument.removeEventListener('focusin', onDocumentFocusIn)
      container.removeAttribute('data-focus-within')
    }
  }, [containerRef])
}
