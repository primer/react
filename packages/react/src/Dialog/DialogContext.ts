import React from 'react'

export const DialogContext = React.createContext<{dialogLabelId: string; dialogDescriptionId: string} | undefined>(
  undefined,
)
