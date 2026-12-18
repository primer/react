import type React from 'react'
import {useContext, useMemo} from 'react'
import {FeatureFlagContext} from './FeatureFlagContext'
import {FeatureFlagScope, type FeatureFlags as FeatureFlagValues} from './FeatureFlagScope'

export type FeatureFlagsProps = React.PropsWithChildren<{
  /** Object where keys are feature flag names and values are boolean */
  flags: FeatureFlagValues
}>

export function FeatureFlags({children, flags}: FeatureFlagsProps) {
  const parentFeatureFlags = useContext(FeatureFlagContext)
  const value = useMemo(() => {
    const scope = FeatureFlagScope.merge(parentFeatureFlags, FeatureFlagScope.create(flags))
    return scope
  }, [parentFeatureFlags, flags])

  return <FeatureFlagContext.Provider value={value}>{children}</FeatureFlagContext.Provider>
}
