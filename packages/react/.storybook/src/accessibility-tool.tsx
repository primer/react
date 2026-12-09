import React, {useCallback} from 'react'
import {useGlobals} from 'storybook/manager-api'
import {ToggleButton} from 'storybook/internal/components'
import {AccessibilityAltIcon} from '@storybook/icons'

export const ADDON_ID = 'show-surrounding-links'
export const TOOL_ID = `${ADDON_ID}/tool`

export const Tool = () => {
  const [{showSurroundingElements}, updateGlobals] = useGlobals()

  const toggleMyTool = useCallback(() => {
    const currentValue = showSurroundingElements ?? window.localStorage.getItem('showSurroundingElements') === 'true'

    window.localStorage.setItem('showSurroundingElements', `${!currentValue}`)

    updateGlobals({
      showSurroundingElements: !currentValue,
    })
  }, [showSurroundingElements, updateGlobals])

  return (
    <ToggleButton
      key={TOOL_ID}
      ariaLabel="Links before/after"
      tooltip="Links before/after"
      onClick={toggleMyTool}
      // eslint-disable-next-line ssr-friendly/no-dom-globals-in-react-fc
      pressed={showSurroundingElements ?? window.localStorage.getItem('showSurroundingElements') === 'true'}
    >
      <AccessibilityAltIcon />
    </ToggleButton>
  )
}
