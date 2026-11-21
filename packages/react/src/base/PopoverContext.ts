import {createContext, useContext} from 'react'
import type {UsePopoverReturn} from './usePopover'

type PopoverContextValue = UsePopoverReturn

const PopoverContext = createContext<PopoverContextValue | null>(null)

function usePopoverContext(): PopoverContextValue {
  const context = useContext(PopoverContext)
  if (context) {
    return context
  }
  throw new Error('Popover components must be used within Popover.Root')
}

export {PopoverContext, usePopoverContext}
export type {PopoverContextValue}
