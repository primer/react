import {createContext, useContext} from 'react'
import type {UseAnchorPositionReturn} from './useAnchorPosition'

const AnchorPositionContext = createContext<UseAnchorPositionReturn | null>(null)

function useAnchorPositionContext(): UseAnchorPositionReturn {
  const context = useContext(AnchorPositionContext)
  if (context) {
    return context
  }
  throw new Error('AnchorPosition components must be used within AnchorPosition.Root')
}

export {AnchorPositionContext, useAnchorPositionContext}
