import {useCallback, useRef, useState} from 'react'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import type {ActionEntry, ListEntry} from './SegmentedControlContext'

export function useSegmentedControlRegistry(list: HTMLUListElement | null) {
  const registeredItems = useRef(new Map<string, ListEntry>())
  const [items, setItems] = useState<ListEntry[]>([])
  const registeredActions = useRef(new Map<string, ActionEntry>())
  const [action, setAction] = useState<ActionEntry>()

  const refreshItems = useCallback(() => {
    const ordered = [...registeredItems.current.values()].sort((a, b) =>
      a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1,
    )
    setItems(previous =>
      previous.length === ordered.length && previous.every((item, index) => item === ordered[index])
        ? previous
        : ordered,
    )
  }, [])

  const registerItem = useCallback(
    (entry: ListEntry) => {
      registeredItems.current.set(entry.id, entry)
      refreshItems()
      return () => {
        registeredItems.current.delete(entry.id)
        refreshItems()
      }
    },
    [refreshItems],
  )

  const registerAction = useCallback((entry: ActionEntry) => {
    registeredActions.current.set(entry.id, entry)
    setAction(registeredActions.current.values().next().value)
    return () => {
      registeredActions.current.delete(entry.id)
      setAction(registeredActions.current.values().next().value)
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (!list) return
    const observer = new MutationObserver(refreshItems)
    observer.observe(list, {childList: true})
    return () => observer.disconnect()
  }, [list, refreshItems])

  return {items, action, registerItem, registerAction}
}
