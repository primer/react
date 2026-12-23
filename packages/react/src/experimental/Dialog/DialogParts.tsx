import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {clsx} from 'clsx'
import {XIcon} from '@primer/octicons-react'
import {IconButton} from '../../Button'
import {useId} from '../../hooks/useId'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {useControllableState} from '../../hooks/useControllableState'
import {useFocusZone} from '../../hooks/useFocusZone'
import {FocusKeys} from '@primer/behaviors'
import {warning} from '../../utils/warning'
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
    if (triggerRef.current === null) triggerRef.current = element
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
          {/* A popup opened from a header must not lay out its own parts, including render target children, as header content. */}
          <DialogHeaderContext.Provider value={null}>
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
          </DialogHeaderContext.Provider>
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
 * The top of the popup. `Dialog.ContextArea` sits above the title row; `Dialog.LeadingAction`, `Dialog.Title`,
 * `Dialog.Actions`, and `Dialog.Close` share the title row; `Dialog.Description` and other content follow the title;
 * `Dialog.Navigation` spans the bottom.
 */
export const DialogHeader = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogHeader(
  {as: Component = 'div', render, className, ...props},
  ref,
) {
  'use memo'
  const inPopup = React.useContext(DialogPopupContext) !== null
  const header = useMemo(() => ({inPopup}), [inPopup])
  return (
    <DialogHeaderContext.Provider value={header}>
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(stableClasses.Header, inPopup && classes.Header, className)}
        partOptions={{name: 'Dialog.Header', as: Component, render, state: {open: true}}}
      />
    </DialogHeaderContext.Provider>
  )
})

export type DialogContextAreaProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * A row above the title row, such as a parent link or a category. Renders a `div` by default.
 */
export const DialogContextArea = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(
  function DialogContextArea({as: Component = 'div', render, className, ...props}, ref) {
    'use memo'
    return (
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(classes.ContextArea, className)}
        partOptions={{name: 'Dialog.ContextArea', as: Component, render, state: {open: true}}}
      />
    )
  },
)

export type DialogLeadingActionProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * Sits before the title on the title row, such as a back button. Renders a `div` by default.
 */
export const DialogLeadingAction = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(
  function DialogLeadingAction({as: Component = 'div', render, className, ...props}, ref) {
    'use memo'
    return (
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(classes.LeadingAction, className)}
        partOptions={{name: 'Dialog.LeadingAction', as: Component, render, state: {open: true}}}
      />
    )
  },
)

export type DialogNavigationProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

/**
 * A full-width row at the bottom of the header for tabs or filters. Renders a `div` by default; use `as="nav"` with
 * `aria-label` or `aria-labelledby` for a navigation landmark.
 */
export const DialogNavigation = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(
  function DialogNavigation({as: Component = 'div', render, className, ...props}, ref) {
    'use memo'
    warning(
      (Component as React.ElementType) === 'nav' && !props['aria-label'] && !props['aria-labelledby'],
      'Use `aria-label` or `aria-labelledby` to label the `nav` landmark rendered by `Dialog.Navigation`.',
    )
    return (
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(classes.Navigation, className)}
        partOptions={{name: 'Dialog.Navigation', as: Component, render, state: {open: true}}}
      />
    )
  },
)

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

type DialogBodyOwnProps = {
  /**
   * Space around the content. `normal` is the default.
   */
  padding?: 'none' | 'condensed' | 'normal'
}

export type DialogBodyProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  DialogBodyOwnProps,
  DialogRenderProps,
  DialogState,
  As
>

/**
 * The scrolling content area. When it can scroll it becomes a focusable region labelled by the title.
 */
export const DialogBody = forwardRenderPart<'div', DialogBodyOwnProps, DialogRenderProps, DialogState>(
  function DialogBody({as: Component = 'div', render, className, padding, ...props}, forwardedRef) {
    'use memo'
    const popup = React.useContext(DialogPopupContext)
    // State tracks the current node, so a swapped `as` or `render` element is observed again.
    const [body, setBody] = useState<HTMLElement | null>(null)
    const ref = useMergedRefs(forwardedRef, setBody)
    // Inside the configured Dialog, its own scrollable region wraps the body.
    const hasOverflow = useScrollable(body) && popup !== null
    const name = useRegionName(body, hasOverflow ? popup.name : undefined)
    return (
      <RenderPart
        {...(hasOverflow ? {role: 'region', tabIndex: 0, ...name} : {})}
        {...props}
        ref={ref}
        data-padding={padding !== undefined && padding !== 'normal' ? padding : undefined}
        className={clsx(stableClasses.Body, classes.Body, popup && stableClasses.DialogOverflowWrapper, className)}
        partOptions={{name: 'Dialog.Body', as: Component, render, state: {open: true}}}
      />
    )
  },
)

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
 * Groups actions. In `Dialog.Footer` it sits at the end of the footer, and arrow keys move between its controls. In
 * `Dialog.Header` it sits on the title row before `Dialog.Close`.
 */
export const DialogActions = forwardRenderPart<'div', object, DialogRenderProps, DialogState>(function DialogActions(
  {as: Component = 'div', render, className, ...props},
  forwardedRef,
) {
  'use memo'
  const inHeader = React.useContext(DialogHeaderContext) !== null
  const zoneRef = useRef<HTMLDivElement>(null)
  const ref = useMergedRefs(forwardedRef, zoneRef)
  // Matches the configured Dialog's footer buttons.
  useFocusZone({
    containerRef: zoneRef,
    bindKeys: FocusKeys.ArrowHorizontal | FocusKeys.Tab,
    focusInStrategy: 'closest',
    disabled: inHeader,
  })
  return (
    <RenderPart
      {...props}
      ref={ref}
      className={clsx(inHeader ? classes.HeaderActions : classes.Actions, className)}
      partOptions={{name: 'Dialog.Actions', as: Component, render, state: {open: true}}}
    />
  )
})

export type DialogCloseRenderProps = DialogRenderProps & {
  ref?: React.RefCallback<HTMLElement>
  type?: 'button' | 'submit' | 'reset'
}

type DialogCloseOwnProps = {
  /**
   * Whether the first Escape press on the focused control closes the popup. Defaults to `true`. When `false`, a
   * tooltip on the control takes the first press and a second press closes the popup.
   */
  closeOnFirstEscape?: boolean
}

export type DialogCloseProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  DialogCloseOwnProps,
  DialogCloseRenderProps,
  DialogState,
  As
>

/**
 * Closes the popup. Renders an invisible `IconButton` labelled "Close" by default; use `render` to close from another
 * element, such as a Cancel button. A disabled or `aria-disabled` close control does not close the popup.
 */
export const DialogClose = forwardRenderPart<'button', DialogCloseOwnProps, DialogCloseRenderProps, DialogState>(
  function DialogClose(
    {
      as: Component = 'button',
      render,
      className,
      closeOnFirstEscape = true,
      'aria-label': label,
      'aria-labelledby': labelledBy,
      ...props
    },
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
        if (event.key !== 'Escape' || !closeOnFirstEscape) return
        event.stopPropagation()
        requestOpenChange(false, 'escape', event.nativeEvent)
      },
    }
    const partClassName = clsx(inHeader?.inPopup && classes.HeaderClose, className)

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
 * Names the scrolling region after the rendered dialog, including names a `render` target supplies.
 */
function useRegionName(body: HTMLElement | null, popupName: RegionName | undefined) {
  const [renderedName, setRenderedName] = useState<RegionName>()
  const inPopup = popupName !== undefined
  useIsomorphicLayoutEffect(() => {
    if (!inPopup) return
    const dialog = body?.closest('[aria-modal]')
    if (!dialog) return
    const report = () =>
      setRenderedName({
        'aria-label': dialog.getAttribute('aria-label') ?? undefined,
        'aria-labelledby': dialog.getAttribute('aria-labelledby') ?? undefined,
      })
    report()
    const observer = new MutationObserver(report)
    observer.observe(dialog, {attributes: true, attributeFilter: ['aria-label', 'aria-labelledby']})
    return () => {
      observer.disconnect()
      setRenderedName(undefined)
    }
  }, [inPopup, body])
  return inPopup ? (renderedName ?? popupName) : undefined
}

type RegionName = {'aria-label'?: string; 'aria-labelledby'?: string}

/**
 * Overflowing content only makes the body a scrolling region when the body can scroll on the overflowing axis. Content
 * can grow inside a body of fixed size, so the body's children are observed too.
 */
function useScrollable(element: HTMLElement | null) {
  const [scrollable, setScrollable] = useState(false)
  useEffect(() => {
    if (!element) return
    const scrolls = (value: string) => value === 'auto' || value === 'scroll'
    const measure = () => {
      const {overflowX, overflowY} = getComputedStyle(element)
      setScrollable(
        (element.scrollHeight > element.clientHeight && scrolls(overflowY)) ||
          (element.scrollWidth > element.clientWidth && scrolls(overflowX)),
      )
    }
    const resizeObserver = new ResizeObserver(measure)
    const observeAll = () => {
      resizeObserver.disconnect()
      resizeObserver.observe(element)
      for (const child of element.children) resizeObserver.observe(child)
    }
    const mutationObserver = new MutationObserver(() => {
      observeAll()
      measure()
    })
    observeAll()
    mutationObserver.observe(element, {childList: true})
    return () => {
      resizeObserver.disconnect()
      mutationObserver.disconnect()
      setScrollable(false)
    }
  }, [element])
  return scrollable
}

function isDisabled(element: HTMLElement) {
  return (element instanceof HTMLButtonElement && element.disabled) || element.getAttribute('aria-disabled') === 'true'
}
