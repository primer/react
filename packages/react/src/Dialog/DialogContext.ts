import React from 'react'

interface DialogContextValue {
  dialogLabelId: string
  onClose: (gesture: 'close-button' | 'escape') => void
}

export const DialogContext = React.createContext<DialogContextValue | undefined>(undefined)
