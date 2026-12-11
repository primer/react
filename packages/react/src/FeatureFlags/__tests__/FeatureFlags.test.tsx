import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {FeatureFlags, useFeatureFlag} from '../../FeatureFlags'
import {FeatureFlagContext} from '../FeatureFlagContext'
import type {FeatureFlagScope} from '../FeatureFlagScope'

describe('FeatureFlags', () => {
  it('should allow a component to check if a feature flag is enabled', () => {
    const calls: Array<boolean> = []

    render(
      <FeatureFlags
        flags={{
          enabledFlag: true,
          disabledFlag: false,
        }}
      >
        <TestFeatureFlag />
      </FeatureFlags>,
    )

    function TestFeatureFlag() {
      calls.push(useFeatureFlag('enabledFlag'))
      calls.push(useFeatureFlag('disabledFlag'))
      return null
    }

    expect(calls).toEqual([true, false])
  })

  it('should set flags that are not defined to `false`', () => {
    const calls: Array<boolean> = []

    render(
      <FeatureFlags flags={{}}>
        <TestFeatureFlag />
      </FeatureFlags>,
    )

    function TestFeatureFlag() {
      calls.push(useFeatureFlag('unknownFlag'))
      return null
    }

    expect(calls).toEqual([false])
  })

  it('ignores a parent context value that is not a feature flag scope', () => {
    const calls: Array<boolean> = []

    render(
      <FeatureFlagContext.Provider value={{flags: {}} as unknown as FeatureFlagScope}>
        <FeatureFlags flags={{enabledFlag: true}}>
          <TestFeatureFlag />
        </FeatureFlags>
      </FeatureFlagContext.Provider>,
    )

    function TestFeatureFlag() {
      calls.push(useFeatureFlag('enabledFlag'))
      return null
    }

    expect(calls).toEqual([true])
  })
})
