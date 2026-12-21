import React, {useCallback, useMemo, useRef, useState} from 'react'
import {clsx} from 'clsx'
import {XIcon} from '@primer/octicons-react'
import {IconButton} from '../../Button'
import {useId} from '../../hooks/useId'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {useControllableState} from '../../hooks/useControllableState'
import {useOverflow} from '../../hooks/useOverflow'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {DialogContext} from '../../Dialog/DialogContext'
import {DialogFrame, type DialogFrameProps, type DialogDismissReason} from '../../Dialog/DialogFrame'
import {RenderPart} from '../../internal/components/RenderPart'
import {mergeProps} from '../../utils/mergeProps'
import {forwardRenderPart, type PolymorphicRenderProps} from '../../internal/utils/renderPart'
import stableClasses from '../../Dialog/Dialog.module.css'
import classes from './Dialog.module.css'
import {
  DialogHeaderContext,
  DialogPopupContext,
  DialogRootContext,
  useDialogPopupContext,
  useDialogRootContext,
  type DialogOpenChange,
  type DialogOpenChangeHandler,
  type DialogOpenChangeReason,
  type DialogState,
} from './DialogPartsContext'

export type {DialogOpenChange, DialogOpenChangeHandler, DialogOpenChangeReason, DialogState}

export type DialogRenderProps = React.HTMLAttributes<HTMLElement>

export interface DialogRootProps {
  /**
   * Provides open state and context for the other parts. Renders no DOM element and takes no `as`, `render`, or `ref`.
   */
  children?: React.ReactNode
  /**
   * Controls whether the popup is open.
   */
  open?: boolean
  /**
   * Initial open state when uncontrolled.
   *
   * @default false
   */
  defaultOpen?: boolean
  /**
   * Receives `{open, reason, event, cancel}` when a part requests a change. Call `cancel()` to keep the current state.
   * Reasons: `trigger-press`, `close-press`, `escape`, and `light-dismiss` (a click on the backdrop).
   */
  onOpenChange?: DialogOpenChangeHandler
}

export function DialogRoot({children, open: openProp, defaultOpen = false, onOpenChange}: DialogRootProps) {
  const [open, setOpen] = useControllableState({name: 'open', value: openProp, defaultValue: defaultOpen})
  const triggerRef = useRef<HTMLElement | null>(null)

  const requestOpenChange = useCallback(
    (nextOpen: boolean, reason: DialogOpenChangeReason, event: Event) => {
      let canceled = false as boolean
      onOpenChange?.({
        open: nextOpen,
        reason,
        event,
        cancel() {
          canceled = true
        },
      })
      if (!canceled) setOpen(nextOpen)
    },
    [onOpenChange, setOpen],
  )

  const registerTrigger = useCallback((element: HTMLElement) => {
    triggerRef.current ??= element
  }, [])
  const unregisterTrigger = useCallback((element: HTMLElement) => {
    if (triggerRef.current === element) triggerRef.current = null
  }, [])
  const activateTrigger = useCallback((element: HTMLElement) => {
    triggerRef.current = element
  }, [])
  const value = useMemo(
    () => ({open, requestOpenChange, triggerRef, registerTrigger, unregisterTrigger, activateTrigger}),
    [open, requestOpenChange, registerTrigger, unregisterTrigger, activateTrigger],
  )
  return <DialogRootContext.Provider value={value}>{children}</DialogRootContext.Provider>
}
DialogRoot.displayName = 'Dialog.Root'

export type DialogTriggerRenderProps = DialogRenderProps & {
  ref?: React.RefCallback<HTMLElement>
  type?: 'button' | 'submit' | 'reset'
}

export type DialogTriggerProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  object,
  DialogTriggerRenderProps,
  DialogState,
  As
>

/**
 * Opens the popup. Renders a `button` with `type="button"` by default. Focus returns here when the popup closes.
 */
export const DialogTrigger = forwardRenderPart<'button', object, DialogTriggerRenderProps, DialogState>(
  function DialogTrigger({as: Component = 'button', render, ...props}, forwardedRef) {
    'use memo'
    const {open, requestOpenChange, registerTrigger, unregisterTrigger, activateTrigger} =
      useDialogRootContext('Dialog.Trigger')
    const elementRef = useRef<HTMLElement | null>(null)
    const register = useCallback(
      (node: HTMLElement | null) => {
        if (node) registerTrigger(node)
        else if (elementRef.current) unregisterTrigger(elementRef.current)
        elementRef.current = node
      },
      [registerTrigger, unregisterTrigger],
    )
    const ref = useMergedRefs(forwardedRef, register)
    const isButton = render !== undefined || (Component as React.ElementType) === 'button'

    return (
      <RenderPart
        {...mergeProps(
          {
            ...(isButton ? {type: 'button' as const} : {}),
            'aria-haspopup': 'dialog' as const,
            'aria-expanded': open,
            onClick: (event: React.MouseEvent<HTMLElement>) => {
              if (isDisabled(event.currentTarget)) return
              activateTrigger(event.currentTarget)
              requestOpenChange(true, 'trigger-press', event.nativeEvent)
            },
          },
          props,
        )}
        ref={ref}
        partOptions={{name: 'Dialog.Trigger', as: Component, render, state: {open}}}
      />
    )
  },
)

type DialogPopupOwnProps = Pick<
  DialogFrameProps,
  'role' | 'width' | 'height' | 'position' | 'align' | 'initialFocusRef' | 'returnFocusRef'
>

export type DialogPopupProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  DialogPopupOwnProps,
  DialogRenderProps,
  DialogState,
  As
>

/**
 * The modal dialog. Renders only while open, in a portal with a backdrop, and traps focus. Labelled by `Dialog.Title`
 * and described by `Dialog.Description` when they render. Content inside can suspend without remounting the dialog.
 */
export const DialogPopup = forwardRenderPart<'div', DialogPopupOwnProps, DialogRenderProps, DialogState>(
  function DialogPopup({as, render, returnFocusRef, children, className, ...props}, ref) {
    'use memo'
    const {open, requestOpenChange, triggerRef} = useDialogRootContext('Dialog.Popup')
    const titleId = useId()
    const [registeredTitleId, setTitleId] = useState<string | undefined>()
    const [descriptionId, setDescriptionId] = useState<string | undefined>()
    const [hasFooter, setHasFooter] = useState(false)
    const onDismiss = useCallback(
      (reason: DialogDismissReason, event: Event) => requestOpenChange(false, reason, event),
      [requestOpenChange],
    )
    const {'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy} = props
    const hasConsumerName = ariaLabel !== undefined || ariaLabelledBy !== undefined
    const labelledBy = hasConsumerName ? ariaLabelledBy : registeredTitleId
    const popupContext = useMemo(
      () => ({
        titleId,
        name: {'aria-label': ariaLabel, 'aria-labelledby': labelledBy},
        setTitleId,
        setDescriptionId,
        setHasFooter,
      }),
      [titleId, ariaLabel, labelledBy],
    )
    const legacyContext = useMemo(() => ({dialogLabelId: titleId}), [titleId])

    if (!open) return null

    return (
      <DialogPopupContext.Provider value={popupContext}>
        <DialogContext.Provider value={legacyContext}>
          <DialogFrame
            {...props}
            aria-labelledby={labelledBy}
            aria-describedby={props['aria-describedby'] ?? descriptionId}
            ref={ref}
            className={clsx(classes.Popup, className)}
            returnFocusRef={returnFocusRef ?? triggerRef}
            hasFooter={hasFooter}
            onDismiss={onDismiss}
            data-component="Dialog.Popup"
            as={as}
            render={render}
          >
            {children}
          </DialogFrame>
        </DialogContext.Provider>
      </DialogPopupContext.Provider>
    )
  },
)

type StructuralPartProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  object,
  DialogRenderProps,
  DialogState,
  As
>

export type DialogHeaderProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * Places `Dialog.Title`, `Dialog.Description`, any other content, and `Dialog.Close` at the top of the popup.
 * `Dialog.Close` sits at the end of the first row.
 */
export const DialogHeader = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogHeader(
  {as: Component = 'div', render, className, ...props},
  ref,
) {
  'use memo'
  const inPopup = React.useContext(DialogPopupContext) !== null
  return (
    <DialogHeaderContext.Provider value={inPopup}>
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(stableClasses.Header, inPopup && classes.Header, className)}
        partOptions={{name: 'Dialog.Header', as: Component, render, state: {open: true}}}
      />
    </DialogHeaderContext.Provider>
  )
})

export type DialogTitleProps<As extends React.ElementType = 'h1'> = PolymorphicRenderProps<
  'h1',
  object,
  DialogRenderProps,
  DialogState,
  As
>

/**
 * Names the popup. Renders an `h1` by default. Its rendered ID labels the dialog unless the popup has
 * `aria-label` or `aria-labelledby`.
 */
export const DialogTitle = forwardRenderPart<'h1', object, DialogRenderProps, DialogState>(function DialogTitle(
  {as: Component = 'h1', render, className, ...props},
  forwardedRef,
) {
  'use memo'
  const popup = React.useContext(DialogPopupContext)
  const legacy = React.useContext(DialogContext)
  const ref = useMergedRefs(forwardedRef, useRegisteredId<HTMLHeadingElement>(popup?.setTitleId))
  return (
    <RenderPart
      {...props}
      id={props.id ?? legacy?.dialogLabelId}
      ref={ref}
      className={clsx(stableClasses.Title, popup && classes.Title, className)}
      partOptions={{name: 'Dialog.Title', as: Component, render, state: {open: true}}}
    />
  )
})

export type DialogDescriptionProps<As extends React.ElementType = 'p'> = PolymorphicRenderProps<
  'p',
  object,
  DialogRenderProps,
  DialogState,
  As
>

/**
 * Describes the popup. Renders a `p` by default. Its rendered ID describes the dialog.
 */
export const DialogDescription = forwardRenderPart<'p', object, DialogRenderProps, DialogState>(
  function DialogDescription({as: Component = 'p', render, className, ...props}, forwardedRef) {
    'use memo'
    const {setDescriptionId} = useDialogPopupContext('Dialog.Description')
    const descriptionId = useId()
    const ref = useMergedRefs(forwardedRef, useRegisteredId<HTMLParagraphElement>(setDescriptionId))
    return (
      <RenderPart
        {...props}
        id={props.id ?? descriptionId}
        ref={ref}
        className={clsx(stableClasses.Subtitle, classes.Description, className)}
        partOptions={{name: 'Dialog.Description', as: Component, render, state: {open: true}}}
      />
    )
  },
)

export type DialogBodyProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * The scrolling content area. When it overflows it becomes a focusable region labelled by the title.
 */
export const DialogBody = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogBody(
  {as: Component = 'div', render, className, ...props},
  forwardedRef,
) {
  'use memo'
  const popup = React.useContext(DialogPopupContext)
  const bodyRef = useRef<HTMLDivElement>(null)
  const ref = useMergedRefs(forwardedRef, bodyRef)
  // Inside the configured Dialog, its own scrollable region wraps the body.
  const hasOverflow = useOverflow(bodyRef) && popup !== null
  const name = useRegionName(bodyRef, hasOverflow ? popup.name : undefined)
  return (
    <RenderPart
      {...(hasOverflow ? {role: 'region', tabIndex: 0, ...name} : {})}
      {...props}
      ref={ref}
      className={clsx(stableClasses.Body, popup && stableClasses.DialogOverflowWrapper, className)}
      partOptions={{name: 'Dialog.Body', as: Component, render, state: {open: true}}}
    />
  )
})

export type DialogFooterProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * The bottom of the popup. Content is aligned to the end. Put buttons in `Dialog.Actions` to keep them at the end while
 * other content sits at the start.
 */
export const DialogFooter = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogFooter(
  {as: Component = 'div', render, className, ...props},
  ref,
) {
  'use memo'
  const setHasFooter = React.useContext(DialogPopupContext)?.setHasFooter
  useIsomorphicLayoutEffect(() => {
    if (!setHasFooter) return
    setHasFooter(true)
    return () => setHasFooter(false)
  }, [setHasFooter])
  return (
    <RenderPart
      {...props}
      ref={ref}
      className={clsx(stableClasses.Footer, className)}
      partOptions={{name: 'Dialog.Footer', as: Component, render, state: {open: true}}}
    />
  )
})

export type DialogActionsProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * Groups the footer's buttons at the end of the footer.
 */
export const DialogActions = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogActions(
  {as: Component = 'div', render, className, ...props},
  ref,
) {
  'use memo'
  return (
    <RenderPart
      {...props}
      ref={ref}
      className={clsx(classes.Actions, className)}
      partOptions={{name: 'Dialog.Actions', as: Component, render, state: {open: true}}}
    />
  )
})

export type DialogCloseRenderProps = DialogRenderProps & {
  ref?: React.RefCallback<HTMLElement>
  type?: 'button' | 'submit' | 'reset'
}

export type DialogCloseProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  object,
  DialogCloseRenderProps,
  DialogState,
  As
>

/**
 * Closes the popup. Renders an invisible `IconButton` labelled "Close" by default; use `render` to close from another
 * element, such as a Cancel button. A disabled or `aria-disabled` close control does not close the popup.
 */
export const DialogClose = forwardRenderPart<'button', object, DialogCloseRenderProps, DialogState>(
  function DialogClose(
    {as: Component = 'button', render, className, 'aria-label': label, 'aria-labelledby': labelledBy, ...props},
    ref,
  ) {
    'use memo'
    const {requestOpenChange} = useDialogRootContext('Dialog.Close')
    const inHeader = React.useContext(DialogHeaderContext)
    const behaviorProps = {
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        if (isDisabled(event.currentTarget)) return
        requestOpenChange(false, 'close-press', event.nativeEvent)
      },
      onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
        // The tooltip's document-level Escape handler would otherwise swallow the first press.
        if (event.key !== 'Escape') return
        event.stopPropagation()
        requestOpenChange(false, 'escape', event.nativeEvent)
      },
    }
    const partClassName = clsx(inHeader && classes.HeaderClose, className)

    if (render !== undefined) {
      return (
        <RenderPart
          {...mergeProps(
            {type: 'button' as const, ...behaviorProps},
            {...props, 'aria-label': label, 'aria-labelledby': labelledBy},
          )}
          ref={ref}
          className={partClassName}
          partOptions={{name: 'Dialog.Close', render, state: {open: true}}}
        />
      )
    }

    return (
      <IconButton
        icon={XIcon}
        variant="invisible"
        {...(labelledBy ? {'aria-labelledby': labelledBy} : {'aria-label': label ?? 'Close'})}
        {...mergeProps(behaviorProps, props)}
        ref={ref as React.Ref<HTMLButtonElement>}
        as={Component}
        className={partClassName}
        data-component="Dialog.Close"
      />
    )
  },
)

/**
 * Reports the rendered element's ID, including IDs a `render` target sets, and keeps it current when it changes.
 */
function useRegisteredId<T extends HTMLElement>(setId: ((id: string | undefined) => void) | undefined) {
  const [element, setElement] = useState<T | null>(null)
  useIsomorphicLayoutEffect(() => {
    if (!setId || !element) return
    const report = () => setId(element.id || undefined)
    report()
    const observer = new MutationObserver(report)
    observer.observe(element, {attributes: true, attributeFilter: ['id']})
    return () => {
      observer.disconnect()
      setId(undefined)
    }
  }, [element, setId])
  return setElement
}

/**
 * The popup's name for the scrolling region. Falls back to the rendered dialog's label when a `render` target names it.
 */
function useRegionName(bodyRef: React.RefObject<HTMLElement | null>, popupName: RegionName | undefined) {
  const [renderedName, setRenderedName] = useState<RegionName>({})
  const needsFallback = popupName !== undefined && !popupName['aria-label'] && !popupName['aria-labelledby']
  useIsomorphicLayoutEffect(() => {
    if (!needsFallback) return
    const dialog = bodyRef.current?.closest('[aria-modal]')
    if (!dialog) return
    const report = () =>
      setRenderedName({
        'aria-label': dialog.getAttribute('aria-label') ?? undefined,
        'aria-labelledby': dialog.getAttribute('aria-labelledby') ?? undefined,
      })
    report()
    const observer = new MutationObserver(report)
    observer.observe(dialog, {attributes: true, attributeFilter: ['aria-label', 'aria-labelledby']})
    return () => observer.disconnect()
  }, [needsFallback, bodyRef])
  return needsFallback ? renderedName : popupName
}

type RegionName = {'aria-label'?: string; 'aria-labelledby'?: string}

function isDisabled(element: HTMLElement) {
  return (element instanceof HTMLButtonElement && element.disabled) || element.getAttribute('aria-disabled') === 'true'
}
