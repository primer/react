import {createContext, useContext} from 'react'

export interface BlankslateState {
  size: 'small' | 'medium' | 'large'
  border: boolean
  narrow: boolean
  spacious: boolean
}

const defaultState: BlankslateState = {
  size: 'medium',
  border: false,
  narrow: false,
  spacious: false,
}

type BlankslateContextType = {
  size: 'small' | 'medium' | 'large'
  compactDefault: boolean
  state: BlankslateState
}

const BlankslateContext = createContext<BlankslateContextType | null>(null)

function useBlankslate(): BlankslateContextType {
  const context = useContext(BlankslateContext)
  if (!context) {
    throw new Error('useBlankslate must be used within a BlankslateProvider')
  }
  return context
}

const Provider = BlankslateContext.Provider

function useBlankslateState(): BlankslateState {
  return useContext(BlankslateContext)?.state ?? defaultState
}

export {Provider, useBlankslate, useBlankslateState}
