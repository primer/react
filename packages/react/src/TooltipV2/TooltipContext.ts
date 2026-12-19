import React from 'react'

export const TooltipContext = React.createContext<{tooltipId?: string}>({})

export const TooltipAnchorLayoutContext = React.createContext<number | undefined>(undefined)
