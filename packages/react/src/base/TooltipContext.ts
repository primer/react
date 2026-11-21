import {createContext, useContext} from 'react'
import type {useAnchorPosition} from './useAnchorPosition'
import type {useTooltip} from './useTooltip'

type TooltipContextValue = ReturnType<typeof useTooltip> &
  ReturnType<typeof useAnchorPosition> & {
    id: string
  }

const TooltipContext = createContext<TooltipContextValue | null>(null)

function useTooltipContext() {
  const context = useContext(TooltipContext)
  if (context) {
    return context
  }
  throw new Error('Tooltip components must be used within Tooltip.Root')
}

export {TooltipContext, useTooltipContext}
