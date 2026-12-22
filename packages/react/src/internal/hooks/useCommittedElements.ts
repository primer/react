import type React from 'react'
import {useEffect, useState} from 'react'
import useLayoutEffect from '../../utils/useIsomorphicLayoutEffect'

type ElementRef = React.RefObject<HTMLElement | null> | undefined

/**
 * Remembers the element each ref last held in a commit, while it remains in the document. A ref can detach in the commit that unmounts the reader,
 * before its cleanup runs. Each ref only resolves to its own element, so a replaced ref is never used.
 */
export function useCommittedElements(getRefs: () => ElementRef[]): (ref: ElementRef) => HTMLElement | null {
  const [store] = useState(() => {
    const elements = new WeakMap<NonNullable<ElementRef>, HTMLElement>()
    return {
      elements,
      // A ref cleared while its element stays in the document still resolves to it, but a removed element doesn't.
      resolve: (ref: ElementRef) => {
        const element = ref ? (ref.current ?? elements.get(ref)) : undefined
        return element?.isConnected ? element : null
      },
    }
  })
  const record = () => {
    for (const ref of getRefs()) {
      if (ref?.current instanceof HTMLElement) store.elements.set(ref, ref.current)
    }
  }
  useLayoutEffect(record)
  // A later sibling's ref attaches after this component's layout effects.
  useEffect(record)
  return store.resolve
}
