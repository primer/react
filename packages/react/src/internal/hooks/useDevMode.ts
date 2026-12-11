import {useFeatureFlag} from '../../FeatureFlags'
import {isDevelopmentBuild} from '../../utils/environment'

/**
 * Whether development-only behavior is on: warnings log and `useDevOnlyEffect`
 * runs. True in development builds, or in production when the
 * `primer_react_dev_mode` feature flag is on. Checks that run outside React,
 * such as deprecation notices and `asSlot()`, stay development-only.
 */
export function useDevMode(): boolean {
  const devModeFlag = useFeatureFlag('primer_react_dev_mode')
  return isDevelopmentBuild() || devModeFlag
}

/**
 * Whether invariants throw. True whenever dev mode is on, or in production when
 * the `primer_react_strict_mode` feature flag is on.
 */
export function useStrictMode(): boolean {
  const devMode = useDevMode()
  const strictModeFlag = useFeatureFlag('primer_react_strict_mode')
  return devMode || strictModeFlag
}
