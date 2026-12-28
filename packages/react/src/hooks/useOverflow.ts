import {useEffect, useState} from 'react'

export function useOverflow<T extends HTMLElement>(ref: React.RefObject<T>) {
  const [hasOverflow, setHasOverflow] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (element === null) {
      return
    }

    const measure = () => {
      setHasOverflow(element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth)
    }

    const resizeObserver = new ResizeObserver(measure)
    const updateObservedElements = (node: Node) => {
      if (!(node instanceof Element)) {
        return
      }

      for (const child of [node, ...node.querySelectorAll('*')]) {
        if (element.contains(child)) {
          resizeObserver.observe(child)
        } else {
          resizeObserver.unobserve(child)
        }
      }
    }
    const mutationObserver = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        for (const node of mutation.removedNodes) {
          updateObservedElements(node)
        }
        for (const node of mutation.addedNodes) {
          updateObservedElements(node)
        }
      }
      measure()
    })

    updateObservedElements(element)
    mutationObserver.observe(element, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    })
    return () => {
      mutationObserver.disconnect()
      resizeObserver.disconnect()
    }
  }, [ref])

  return hasOverflow
}
