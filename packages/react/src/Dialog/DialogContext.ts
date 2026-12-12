import React from 'react'
import type {RegisterId} from '../internal/hooks/useRegisteredId'

export type DialogContextValue = {
  titleId: string
  subtitleId: string
  hasComposedHeader: boolean
  registerTitle: RegisterId
  registerSubtitle: RegisterId
}

export const DialogContext = React.createContext<DialogContextValue | undefined>(undefined)
