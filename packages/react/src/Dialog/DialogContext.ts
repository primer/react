import React from 'react'

interface DialogContextValue {
  dialogLabelId: string
}

export const DialogContext = React.createContext<DialogContextValue | undefined>(undefined)
