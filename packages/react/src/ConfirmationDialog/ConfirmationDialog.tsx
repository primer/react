import type React from 'react'
import {forwardRef, useCallback} from 'react'
import type {DialogButtonProps, DialogWidth, DialogHeight} from '../Dialog'
import {Dialog} from '../Dialog'
import {useId} from '../hooks/useId'

/**
 * Props to customize the ConfirmationDialog.
 */
export interface ConfirmationDialogProps {
  /**
   * This callback is invoked when a gesture to close the dialog is performed.
   * The first argument indicates the gesture.
   */
  onClose: (gesture: 'confirm' | 'close-button' | 'cancel' | 'escape') => void

  /**
   * The title of the ConfirmationDialog. This is usually a brief question.
   */
  title: React.ReactNode

  /**
   * The text to use for the cancel button.
   *
   * @default 'Cancel'
   */
  cancelButtonContent?: React.ReactNode

  /**
   * The text to use for the confirm button.
   *
   * @default 'OK'
   */
  confirmButtonContent?: React.ReactNode

  /**
   * The type of button to use for the confirm button.
   *
   * @default 'normal'
   */
  confirmButtonType?: 'normal' | 'primary' | 'danger'

  /**
   * Whether the cancel button is in a loading state.
   *
   * @default false
   */
  cancelButtonLoading?: boolean

  /**
   * Whether the confirm button is in a loading state.
   *
   * @default false
   */
  confirmButtonLoading?: boolean

  /**
   * Overrides the button that should be initially focused when the dialog is opened. By default, the confirm button
   * is focused initially unless it is a dangerous action, in which case the cancel button is focused. This should
   * rarely be overridden, in order to ensure that the user does not accidentally confirm a dangerous action.
   */
  overrideButtonFocus?: 'cancel' | 'confirm'

  /**
   * Additional class names to apply to the dialog
   */
  className?: string

  /**
   * The width of the dialog.
   * small: 296px
   * medium: 320px
   * large: 480px
   * xlarge: 640px
   *
   * Also accepts any valid CSS width value (e.g. '400px', '80rem') or a number,
   * which is interpreted as a pixel width.
   *
   * @default 'medium'
   */
  width?: DialogWidth

  /**
   * The height of the dialog.
   * small: 480px
   * large: 640px
   * auto: variable based on contents
   *
   * @default 'auto'
   */
  height?: DialogHeight
}

type Props = React.PropsWithChildren<ConfirmationDialogProps>

/**
 * A ConfirmationDialog is a special kind of dialog with more rigid behavior. It
 * is used to confirm a user action. ConfirmationDialogs always have exactly
 * two buttons: one to cancel the action and one to confirm it. No custom
 * rendering capabilities are provided for ConfirmationDialog. The ref targets
 * the dialog element.
 */
export const ConfirmationDialog = forwardRef<HTMLDivElement, Props>((props, ref) => {
  const {
    onClose,
    title,
    cancelButtonContent = 'Cancel',
    confirmButtonContent = 'OK',
    confirmButtonType = 'normal',
    cancelButtonLoading = false,
    confirmButtonLoading = false,
    children,
    className,
    width = 'medium',
    height,
    overrideButtonFocus,
  } = props

  const messageId = useId()
  const onCancelButtonClick = useCallback(() => {
    onClose('cancel')
  }, [onClose])
  const onConfirmButtonClick = useCallback(() => {
    onClose('confirm')
  }, [onClose])
  const isConfirmationDangerous = confirmButtonType === 'danger'
  const buttonToFocus =
    overrideButtonFocus !== undefined ? overrideButtonFocus : isConfirmationDangerous ? 'cancel' : 'confirm'
  const cancelButton: DialogButtonProps = {
    content: cancelButtonContent,
    onClick: onCancelButtonClick,
    autoFocus: buttonToFocus === 'cancel',
    loading: cancelButtonLoading,
  }
  const confirmButton: DialogButtonProps = {
    content: confirmButtonContent,
    buttonType: confirmButtonType,
    onClick: onConfirmButtonClick,
    autoFocus: buttonToFocus === 'confirm',
    loading: confirmButtonLoading,
  }
  const footerButtons = [cancelButton, confirmButton]
  return (
    <Dialog
      ref={ref}
      data-component="ConfirmationDialog"
      onClose={onClose}
      title={title}
      footerButtons={footerButtons}
      role="alertdialog"
      width={width}
      height={height}
      className={className}
      aria-describedby={messageId}
    >
      <div id={messageId}>{children}</div>
    </Dialog>
  )
})
