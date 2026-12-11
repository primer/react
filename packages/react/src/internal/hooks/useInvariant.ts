import {invariant} from '../../utils/invariant'
import {useStrictMode} from './useDevMode'

function noop() {}

/**
 * Returns `invariant()` when strict mode is on, and a no-op otherwise.
 */
export function useInvariant(): typeof invariant {
  return useStrictMode() ? invariant : noop
}
