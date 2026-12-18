import type React from 'react'
import {ConfirmationDialog} from '../ConfirmationDialog/ConfirmationDialog'

export type TableErrorDialogProps = React.PropsWithChildren<{
  /**
   * The title of the dialog. This is usually a short description of the error.
   *
   * @default 'Error'
   */
  title?: string

  /**
   * Event handler called when the user clicks the retry button.
   */
  onRetry?: () => void

  /**
   * Event handler called when the dialog is dismissed.
   */
  onDismiss?: () => void
}>

export function ErrorDialog({title = 'Error', children, onRetry, onDismiss}: TableErrorDialogProps) {
  return (
    <ConfirmationDialog
      title={title}
      onClose={gesture => {
        if (gesture === 'confirm') {
          onRetry?.()
        } else {
          onDismiss?.()
        }
      }}
      confirmButtonContent="Retry"
      cancelButtonContent="Dismiss"
    >
      {children}
    </ConfirmationDialog>
  )
}
