// Aliased so `exhaustive-deps` skips this forwarding call. It checks each
// `useDevOnlyEffect` call site instead, through `additionalEffectHooks` in
// `eslint.config.mjs`, so callers get the same deps lint as a plain `useEffect`.
import {useEffect as useForwardedEffect, type DependencyList, type EffectCallback} from 'react'
import {useDevMode} from './useDevMode'

/**
 * Runs an effect only when dev mode is on (see `useDevMode`). The effect is
 * always registered so the Hook order does not change when dev mode toggles.
 *
 * @param effect The effect callback to run in dev mode.
 * @param deps Dependency list, same semantics as `useEffect`.
 */
export function useDevOnlyEffect(effect: EffectCallback, deps?: DependencyList): void {
  const devMode = useDevMode()
  useForwardedEffect(
    () => {
      if (!devMode) return
      return effect()
    },
    deps === undefined ? undefined : [devMode, ...deps],
  )
}
