import React from 'react'
import {clsx} from 'clsx'
import {AnchoredOverlay, type AnchoredOverlayProps} from '../AnchoredOverlay'
import {FormControlContext} from '../FormControl/_FormControlContext'
import type {TouchOrMouseEvent} from '../hooks/useOnOutsideClick'
import {useResponsiveValue} from '../hooks/useResponsiveValue'
import {useMergedRefs} from '../hooks/useMergedRefs'
import Portal from '../Portal'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {ParentPanelContext, SelectPanelDialogContext, useSelectPanelContext} from './SelectPanelContext'
import classes from './SelectPanelOverlay.module.css'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import {warning} from '../utils/warning'
import {Part, type PartProps, type PartComponent} from '../internal/components/Part'
import type {SelectPanelEvent} from './useSelectPanel'
import type {AriaRole} from '../utils/types'

export interface OverlayOwnProps
  extends Omit<
    AnchoredOverlayProps,
    | 'open'
    | 'renderAnchor'
    | 'anchorRef'
    | 'onOpen'
    | 'onClose'
    | 'focusZoneSettings'
    | 'variant'
    | '_privateOnOpenChange'
  > {
  renderAnchor?: AnchoredOverlayProps['renderAnchor']
  anchorRef?: React.RefObject<HTMLElement | null>
  onOpen?: AnchoredOverlayProps['onOpen']
  onClose?: AnchoredOverlayProps['onClose']
  /**
   * Defaults to anchored on regular viewports and fullscreen on narrow viewports.
   */
  variant?: {
    regular?: 'anchored' | 'modal'
    narrow?: 'anchored' | 'fullscreen' | 'bottom-sheet'
  }
  children?: React.ReactNode
  role?: AriaRole
}

export interface SelectPanelOverlayState {
  open: boolean
}
export type SelectPanelOverlayProps = PartProps<'div', OverlayOwnProps, SelectPanelOverlayState>

function restoreParentFocus(
  anchor: HTMLElement | null,
  overlayRef: React.RefObject<HTMLElement | null>,
  parentInputRef: React.RefObject<HTMLElement | null>,
  parentAnchorRef: React.RefObject<HTMLElement | null>,
) {
  const fallback = parentInputRef.current ?? parentAnchorRef.current
  if (!overlayRef.current?.isConnected && !anchor?.isConnected && fallback?.isConnected) {
    fallback.focus()
  }
}

export const SelectPanelOverlay = React.forwardRef<HTMLDivElement, SelectPanelOverlayProps>(function SelectPanelOverlay(
  {
    as,
    render,
    children,
    renderAnchor = null,
    anchorRef: suppliedAnchorRef,
    onOpen,
    onClose,
    overlayProps,
    focusTrapSettings,
    variant,
    className,
    cssAnchorPositioningSettings,
    width = 'medium',
    height,
    align,
    side,
    anchorOffset,
    alignmentOffset,
    displayInViewport,
    anchorId,
    preventOverflow,
    pinPosition,
    onPositionChange,
    displayCloseButton = false,
    closeButtonProps,
    renderAs,
    ...props
  },
  forwardedRef,
) {
  const state = useSelectPanelContext()
  const parent = React.useContext(ParentPanelContext)
  const anchorRef = suppliedAnchorRef ?? state.anchorRef
  const overlayRef = React.useRef<HTMLDivElement>(null)
  const ref = useMergedRefs(overlayRef, useMergedRefs(forwardedRef, overlayProps?.ref ?? null))
  const panelId = overlayProps?.id ?? props.id ?? `${state.id}-panel`
  const {setPanelId, dismiss, requestOpenChange} = state
  const parentInputRef = parent?.inputRef
  const parentAnchorRef = parent?.anchorRef
  const responsiveVariant = {
    regular: variant?.regular ?? 'anchored',
    narrow: variant?.narrow ?? 'fullscreen',
  }
  const currentVariant = useResponsiveValue(responsiveVariant, 'anchored')
  const positionedByViewport = currentVariant !== 'anchored'

  // Warn during development if the open panel has no name for screen readers.
  useDevOnlyEffect(() => {
    const element = overlayRef.current
    if (!state.open || !element) return
    const label = element.getAttribute('aria-label')
    const title = state.labelledByRef.current ?? element.getAttribute('aria-labelledby')
    warning(
      !label && !(title && element.ownerDocument.getElementById(title)?.textContent.trim()),
      'SelectPanel: No accessible name provided. Render a Title, or pass overlayProps aria-label.',
    )
  }, [state.open, state.labelledBy, state.labelledByRef])

  useLayoutEffect(() => {
    const renderedId = overlayRef.current?.id ?? panelId
    if (state.panelId !== renderedId) {
      setPanelId(renderedId)
    }
  })

  React.useEffect(() => {
    if (!state.open || !parentInputRef || !parentAnchorRef) return
    const anchor = anchorRef.current
    return () => {
      // Wait for the DOM update before restoring focus. Keep focus here if the parent refuses to close this panel.
      queueMicrotask(() => restoreParentFocus(anchor, overlayRef, parentInputRef, parentAnchorRef))
    }
  }, [state.open, anchorRef, parentInputRef, parentAnchorRef])

  const handleOpen = React.useCallback<NonNullable<AnchoredOverlayProps['onOpen']>>(
    (gesture, event) => {
      if (onOpen) onOpen(gesture, event)
      else requestOpenChange(true, gesture === 'anchor-click' ? 'toggle-popover' : 'trigger-keydown', event)
    },
    [onOpen, requestOpenChange],
  )
  const handleClose = React.useCallback(
    (gesture: Parameters<NonNullable<AnchoredOverlayProps['onClose']>>[0], event?: SelectPanelEvent) => {
      if (onClose) return onClose(gesture)
      return dismiss(
        gesture === 'anchor-click'
          ? 'toggle-popover'
          : gesture === 'escape'
            ? 'escape-key'
            : gesture === 'click-outside'
              ? 'outside-press'
              : gesture,
        event,
      )
    },
    [onClose, dismiss],
  )
  const handleEscape = (event: KeyboardEvent) => {
    handleClose('escape', event)
    event.preventDefault()
  }
  const handleClickOutside = (event: TouchOrMouseEvent) => {
    const document = overlayRef.current?.ownerDocument
    if (!positionedByViewport && document && event.type === 'mousedown') {
      // Closing on mousedown must not let the rest of that gesture activate the page behind the panel.
      const gesture = new AbortController()
      const options = {capture: true, signal: gesture.signal}
      document.addEventListener(
        'click',
        click => {
          if (click.detail === 0) return
          click.preventDefault()
          click.stopPropagation()
          gesture.abort()
        },
        options,
      )
      document.addEventListener('mouseup', () => setTimeout(() => gesture.abort()), options)
      document.addEventListener('pointercancel', () => gesture.abort(), options)
      document.addEventListener(
        'mousedown',
        next => {
          if (next !== event) gesture.abort()
        },
        options,
      )
      event.stopPropagation()
    }
    handleClose('click-outside', event)
    // Stop this click from closing parent panels too.
    event.preventDefault()
  }

  const anchoredOverlayProps: AnchoredOverlayProps = {
    width,
    height,
    align,
    side,
    anchorOffset,
    alignmentOffset,
    displayInViewport,
    anchorId,
    preventOverflow,
    pinPosition,
    onPositionChange,
    displayCloseButton,
    closeButtonProps,
    renderAs,
    className,
    open: state.open,
    renderAnchor,
    anchorRef,
    cssAnchorPositioningSettings: {
      ...cssAnchorPositioningSettings,
      // Modal, fullscreen, and bottom-sheet layouts use the viewport, not the trigger.
      disable: positionedByViewport || cssAnchorPositioningSettings?.disable,
    },
    onOpen: handleOpen,
    onClose: handleClose,
    _privateOnOpenChange: change => {
      if (change.open) {
        if (onOpen) onOpen(change.reason, change.reason === 'anchor-key-press' ? change.event : undefined)
        else
          requestOpenChange(true, change.reason === 'anchor-click' ? 'toggle-popover' : 'trigger-keydown', change.event)
      } else {
        handleClose(change.reason, change.event)
      }
    },
    variant: {
      regular: 'anchored',
      narrow: responsiveVariant.narrow === 'fullscreen' ? 'fullscreen' : 'anchored',
    },
    focusZoneSettings: {disabled: true},
    focusTrapSettings: {
      initialFocusRef: state.inputRef,
      ...(positionedByViewport ? {disabled: !state.open} : {}),
      ...focusTrapSettings,
    },
    overlayProps: {
      role: 'dialog',
      'aria-modal': true,
      'aria-labelledby': (
        overlayProps && 'aria-label' in overlayProps ? overlayProps['aria-label'] : props['aria-label']
      )
        ? undefined
        : state.labelledBy,
      'aria-describedby': state.describedBy,
      initialFocusRef: state.inputRef,
      ...(positionedByViewport ? {visibility: 'visible', anchorSide: undefined} : {}),
      ...props,
      ...overlayProps,
      id: panelId,
      ignoreClickRefs: [anchorRef, ...(overlayProps?.ignoreClickRefs ?? [])],
      ...{'data-variant': currentVariant},
      className: clsx(classes.Overlay, overlayProps?.className ?? className),
      ref,
      onEscape: handleEscape,
      onClickOutside: handleClickOutside,
    },
  }

  return (
    <Part as={as} render={render} defaultAs="div" state={{open: state.open}} scope="overlay">
      {/* Keep the backdrop in the same portal root as the panel, outside the surrounding page layout. */}
      {state.open && positionedByViewport ? (
        <Portal containerName={overlayProps?.portalContainerName}>
          <div
            aria-hidden="true"
            className={classes.Backdrop}
            data-component="SelectPanel.Backdrop"
            data-variant={currentVariant}
          />
        </Portal>
      ) : null}
      <AnchoredOverlay {...anchoredOverlayProps}>
        <SelectPanelDialogContext.Provider value={true}>
          <FormControlContext.Provider value={null}>{children}</FormControlContext.Provider>
        </SelectPanelDialogContext.Provider>
      </AnchoredOverlay>
    </Part>
  )
}) as PartComponent<'div', OverlayOwnProps, SelectPanelOverlayState>
