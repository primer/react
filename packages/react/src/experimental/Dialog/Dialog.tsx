import React from 'react'
import {Dialog as ConfiguredDialog} from '../../Dialog'
import type {DialogComponent as ConfiguredDialogComponent, DialogPolymorphicProps} from '../../Dialog/Dialog'
import {asSlot} from '../../utils/as-slot'
import {
  DialogActions,
  DialogBody,
  DialogClose,
  DialogContextArea,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogLeadingAction,
  DialogNavigation,
  DialogPopup,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from './DialogParts'
import {DialogHeaderContext, DialogPopupContext, DialogRootContext} from './DialogPartsContext'

const DialogComponent = React.forwardRef<HTMLDivElement, DialogPolymorphicProps>(function Dialog(props, ref) {
  // A configured dialog opened from inside a composed one must not register with the outer popup.
  return (
    <DialogRootContext.Provider value={null}>
      <DialogPopupContext.Provider value={null}>
        <DialogHeaderContext.Provider value={null}>
          <ConfiguredDialog {...props} ref={ref} />
        </DialogHeaderContext.Provider>
      </DialogPopupContext.Provider>
    </DialogRootContext.Provider>
  )
})

DialogTrigger.displayName = 'Dialog.Trigger'
DialogPopup.displayName = 'Dialog.Popup'
DialogHeader.displayName = 'Dialog.Header'
DialogContextArea.displayName = 'Dialog.ContextArea'
DialogLeadingAction.displayName = 'Dialog.LeadingAction'
DialogNavigation.displayName = 'Dialog.Navigation'
DialogTitle.displayName = 'Dialog.Title'
DialogDescription.displayName = 'Dialog.Description'
DialogBody.displayName = 'Dialog.Body'
DialogFooter.displayName = 'Dialog.Footer'
DialogActions.displayName = 'Dialog.Actions'
DialogClose.displayName = 'Dialog.Close'

/**
 * The configured `Dialog`, plus parts for composing a dialog from `Dialog.Root`. `Dialog.Header`, `Dialog.Title`,
 * `Dialog.Body` and `Dialog.Footer` also work as children of the configured `Dialog`.
 */
export const Dialog = Object.assign(DialogComponent as ConfiguredDialogComponent, {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Popup: DialogPopup,
  Header: asSlot(DialogHeader, ConfiguredDialog.Header),
  ContextArea: DialogContextArea,
  LeadingAction: DialogLeadingAction,
  Navigation: DialogNavigation,
  Title: DialogTitle,
  Subtitle: ConfiguredDialog.Subtitle,
  Description: DialogDescription,
  Body: asSlot(DialogBody, ConfiguredDialog.Body),
  Footer: asSlot(DialogFooter, ConfiguredDialog.Footer),
  Actions: DialogActions,
  Buttons: ConfiguredDialog.Buttons,
  CloseButton: ConfiguredDialog.CloseButton,
  Close: DialogClose,
})
