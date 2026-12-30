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

function AppearanceTool() {
  const [{appearance}, updateGlobals] = useGlobals()
  const modern = appearance === 'modern'

  return (
    <ToggleButton
      variant="ghost"
      padding="small"
      ariaLabel="Modern look"
      tooltip='Toggle "modern look"'
      pressed={modern}
      onClick={() => updateGlobals({appearance: modern ? 'legacy' : 'modern'})}
    >
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect width="16" height="6" x="2" y="2" rx="2" />
        <path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect width="4" height="6" x="8" y="16" rx="1" />
      </svg>
      {modern && 'Modern'}
    </ToggleButton>
  )
}

addons.register('appearance', () => {
  addons.add('appearance/tool', {
    type: types.TOOL,
    title: 'Modern appearance',
    match: ({viewMode}) => viewMode === 'story' || viewMode === 'docs',
    render: AppearanceTool,
  })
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
