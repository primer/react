import {useSyncExternalStore} from 'react'

const subscribe = () => () => {}
const getSnapshot = () => true
const getServerSnapshot = () => false

/**
 * Returns `true` only when React is rendering on the client, and not as part of
 * hydrating server-rendered markup.
 *
 * `useSyncExternalStore` is used rather than a `useEffect`/`useState` "is mounted"
 * flag because it only defers the renders that need it: it returns `false` while
 * server rendering and for the hydration pass (keeping hydration consistent with
 * the server markup), but `true` from the very first render of a client-only render.
 */
export function useIsClientRender() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
