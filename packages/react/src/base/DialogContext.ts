import {createContext, useContext} from 'react'

type DialogContextValue = {
  id: string
  titleId: string
  command: 'show-modal' | 'show'
}

const DialogContext = createContext<DialogContextValue | null>(null)

function useDialog(): DialogContextValue {
  const value = useContext(DialogContext)
  if (value) {
    return value
  }
  throw new Error('useDialogContext must be used within Dialog.Root')
}

export {DialogContext, useDialog}
