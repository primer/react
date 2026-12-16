import {useEffect, useState} from 'react'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {mergeIdRefs, splitIdRefs} from '../utils/idRefs'

/**
 * Merges a consumer `aria-describedby` with the component's description IDs, like `mergeIdRefs`. A component ID is
 * dropped when a consumer ID references an element inside it, so that text isn't read twice. Consumers can render the
 * referenced element inside their own components, so containment is checked in the DOM after each render, and
 * server-rendered markup keeps both IDs until hydration.
 */
export function useMergedDescribedBy(consumerIds: string | undefined, componentIds: string | undefined) {
  const [containingIds, setContainingIds] = useState('')

  const updateContainingIds = () => setContainingIds(findContainingIds(consumerIds, componentIds))
  useIsomorphicLayoutEffect(updateContainingIds)
  // A portal attaches its content to the document after its children's layout effects run, so check again after it
  // has. The description's content can also change without this component rendering, so watch it.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-you-might-not-need-an-effect/no-adjust-state-on-prop-change -- containment comes from the rendered DOM
    setContainingIds(findContainingIds(consumerIds, componentIds))
    if (!consumerIds || !componentIds || typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(() => setContainingIds(findContainingIds(consumerIds, componentIds)))
    for (const id of splitIdRefs(componentIds)) {
      const element = document.getElementById(id)
      if (element) observer.observe(element, {childList: true, subtree: true, attributeFilter: ['id']})
    }
    return () => observer.disconnect()
  }, [consumerIds, componentIds])

  const dropped = new Set(splitIdRefs(containingIds))
  return mergeIdRefs(consumerIds, ...splitIdRefs(componentIds).filter(id => !dropped.has(id)))
}

function findContainingIds(consumerIds: string | undefined, componentIds: string | undefined) {
  if (!consumerIds || !componentIds || typeof document === 'undefined') return ''
  const referenced = splitIdRefs(consumerIds).flatMap(id => document.getElementById(id) ?? [])
  return splitIdRefs(componentIds)
    .filter(id => {
      const element = document.getElementById(id)
      return element && referenced.some(node => node !== element && element.contains(node))
    })
    .join(' ')
}
