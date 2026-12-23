import React from 'react'

export type DialogOpenChangeReason = 'trigger-press' | 'close-press' | 'escape' | 'light-dismiss'

export type DialogOpenChange = {
  open: boolean
  reason: DialogOpenChangeReason
  event: Event
  cancel(): void
}

export type DialogOpenChangeHandler = (change: DialogOpenChange) => void

export interface DialogState {
  readonly open: boolean
}

export interface DialogRootContextValue {
  open: boolean
  requestOpenChange: (open: boolean, reason: DialogOpenChangeReason, event: Event) => void
  triggerRef: React.RefObject<HTMLElement | null>
  /** Records a mounted trigger as the focus-return target when no trigger has opened the popup yet. */
  registerTrigger: (element: HTMLElement) => void
  unregisterTrigger: (element: HTMLElement) => void
  /** Records the trigger that opened the popup. */
  activateTrigger: (element: HTMLElement) => void
}

export interface DialogPopupContextValue {
  titleId: string
  /** The popup's accessible name, reused to label the scrolling body. */
  name: {'aria-label'?: string; 'aria-labelledby'?: string}
  setTitleId: (id: string | undefined) => void
  setDescriptionId: (id: string | undefined) => void
  setHasFooter: (hasFooter: boolean) => void
}

export const DialogRootContext = React.createContext<DialogRootContextValue | null>(null)
export const DialogPopupContext = React.createContext<DialogPopupContextValue | null>(null)
/** Set inside `Dialog.Header`. `inPopup` is true when the header is part of a composed `Dialog.Popup`. */
export const DialogHeaderContext = React.createContext<{inPopup: boolean} | null>(null)

export function useDialogRootContext(part: string) {
  const context = React.useContext(DialogRootContext)
  if (!context) throw new Error(`<${part}> must be rendered inside <Dialog.Root>.`)
  return context
}

export function useDialogPopupContext(part: string) {
  const context = React.useContext(DialogPopupContext)
  if (!context) throw new Error(`<${part}> must be rendered inside <Dialog.Popup>.`)
  return context
}
