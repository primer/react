import {addons, types, useGlobals} from 'storybook/manager-api'
import {ActionList, PopoverProvider, ToggleButton} from 'storybook/internal/components'
import {BeakerIcon, CheckIcon} from '@primer/octicons-react'
import React from 'react'
import {Tool, TOOL_ID, ADDON_ID} from './src/accessibility-tool'
import theme from './theme'
import {DefaultFeatureFlags} from '../src/FeatureFlags/DefaultFeatureFlags'

addons.setConfig({
  theme,
})

addons.register(ADDON_ID, () => {
  // Register the tool
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'Show surrounding links',
    match: ({viewMode}) => !!(viewMode && viewMode.match(/^(story|docs)$/)),
    render: Tool,
  })
})

const featureFlagList = Array.from(DefaultFeatureFlags.flags.keys())

export const FeatureFlagToolbar = () => {
  const [{featureFlags}, updateGlobals] = useGlobals()
  const hasFeatureEnabled = Object.values(featureFlags ?? {}).find(value => {
    return value
  })

  return (
    <PopoverProvider
      ariaLabel="Feature flags"
      placement="top"
      popover={({onHide}) => (
        <ActionList aria-label="Feature flags">
          {featureFlagList.map(featureFlag => {
            const active = Boolean(featureFlags?.[featureFlag])
            return (
              <ActionList.Item key={featureFlag} active={active}>
                <ActionList.Toggle
                  pressed={active}
                  ariaLabel={`Toggle ${featureFlag}`}
                  onClick={() => {
                    updateGlobals({
                      featureFlags: {
                        ...featureFlags,
                        [featureFlag]: !active,
                      },
                    })
                    onHide()
                  }}
                >
                  {active && (
                    <ActionList.Icon>
                      <CheckIcon />
                    </ActionList.Icon>
                  )}
                  {featureFlag}
                </ActionList.Toggle>
              </ActionList.Item>
            )
          })}
        </ActionList>
      )}
    >
      <ToggleButton
        pressed={Boolean(hasFeatureEnabled)}
        ariaLabel="Toggle feature flags"
        tooltip="Toggle feature flags"
      >
        <BeakerIcon size={14} />
      </ToggleButton>
    </PopoverProvider>
  )
}

addons.register('FEATURE_FLAG_ADDON', () => {
  addons.add('FEATURE_FLAG_ADDON/toolbar', {
    type: types.TOOL,
    match: ({tabId, viewMode}) => {
      return !tabId && viewMode === 'story'
    },
    render: FeatureFlagToolbar,
  })
})
