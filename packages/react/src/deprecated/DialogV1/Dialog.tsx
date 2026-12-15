import React, {forwardRef, useRef, type HTMLAttributes} from 'react'
import {IconButton} from '../../Button'
import useDialog from '../../hooks/useDialog'
import type {ComponentProps} from '../../utils/types'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {XIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import classes from './Dialog.module.css'

// Dialog v1
const noop = () => null

type StyledDialogBaseProps = {
  narrow?: boolean
  wide?: boolean
  as?: React.ElementType
}

export type DialogHeaderProps = React.PropsWithChildren<HTMLAttributes<HTMLDivElement>> & {
  as?: React.ElementType
}

function DialogHeader({children, className, as: Component = 'div', ...rest}: DialogHeaderProps) {
  if (React.Children.toArray(children).every(ch => typeof ch === 'string')) {
    children = <span className={classes.HeaderChild}>{children}</span>
  }

  return (
    <Component {...rest} className={clsx(classes.Header, className)}>
      {children}
    </Component>
  )
}

type InternalDialogProps = {
  /** Whether or not the dialog is open */
  isOpen?: boolean
  /** Function that will be called when the dialog is closed */
  onDismiss?: () => void
  /** Element inside of the `Dialog` you'd like to be focused when the Dialog is opened. If nothing is passed to `initialFocusRef` the close button is focused. */
  initialFocusRef?: React.RefObject<HTMLElement | null>
  /** The element to restore focus back to after the `Dialog` is closed */
  returnFocusRef?: React.RefObject<HTMLElement | null>
  as?: React.ElementType
} & StyledDialogBaseProps &
  HTMLAttributes<HTMLDivElement>

const Dialog = forwardRef<HTMLDivElement, InternalDialogProps>(
  (
    {children, onDismiss = noop, isOpen, initialFocusRef, returnFocusRef, className, as: Component = 'div', ...props},
    forwardedRef,
  ) => {
    const overlayRef = useRef(null)
    const modalRef = useRef<HTMLDivElement>(null)
    const mergedRef = useMergedRefs(forwardedRef, modalRef)
    const closeButtonRef = useRef(null)

    const onCloseClick = () => {
      onDismiss()
      if (returnFocusRef && returnFocusRef.current) {
        returnFocusRef.current.focus()
      }
    }

    const {getDialogProps} = useDialog({
      modalRef,
      onDismiss: onCloseClick,
      isOpen,
      initialFocusRef,
      closeButtonRef,
      returnFocusRef,
      overlayRef,
    })

    return isOpen ? (
      <>
        <span className={classes.Overlay} ref={overlayRef} />
        <Component
          tabIndex={-1}
          ref={mergedRef}
          role="dialog"
          aria-modal="true"
          {...props}
          {...getDialogProps()}
          className={clsx(classes.Dialog, className)}
          data-width={props.wide ? 'wide' : props.narrow ? 'narrow' : 'default'}
        >
          <IconButton
            icon={XIcon}
            ref={closeButtonRef}
            onClick={onCloseClick}
            aria-label="Close"
            variant="invisible"
            className={classes.CloseIcon}
          />
          {children}
        </Component>
      </>
    ) : null
  },
)

DialogHeader.displayName = 'Dialog.Header'
Dialog.displayName = 'Dialog'

export type DialogProps = ComponentProps<typeof Dialog>
export default Object.assign(Dialog, {Header: DialogHeader})
