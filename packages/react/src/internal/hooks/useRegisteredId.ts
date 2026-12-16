import {useCallback, useRef, useState} from 'react'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'

export type RegisterId = (id: string) => () => void

/**
 * Tracks the ID of a part that can render anywhere inside a component, so the component only references the part
 * while it is rendered and follows any `id` the consumer sets on it. Share `register` with the part through context
 * and call `useRegisterId` in the part.
 *
 * @param initialId The ID to reference before the first commit, such as during server rendering. It's cleared on
 * mount if no part registers.
 */
export function useRegisteredId(initialId?: string): [id: string | undefined, register: RegisterId] {
  const [id, setId] = useState(initialId)
  const hasRegistered = useRef(false)
  const register = useCallback<RegisterId>(nextId => {
    hasRegistered.current = true
    setId(nextId)
    return () => setId(current => (current === nextId ? undefined : current))
  }, [])

  // Parts' layout effects run before this one, so nothing has registered if the flag is still unset.
  useIsomorphicLayoutEffect(() => {
    if (!hasRegistered.current) setId(undefined)
  }, [])

  return [id, register]
}

/**
 * Registers a rendered part's ID with the component that references it. See `useRegisteredId`.
 */
export function useRegisterId(register: RegisterId | undefined, id: string | undefined) {
  useIsomorphicLayoutEffect(() => {
    if (!register || !id) return
    return register(id)
  }, [register, id])
}
