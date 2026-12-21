import React, {useCallback, useRef, useState, type CSSProperties} from 'react'
import {clsx} from 'clsx'
import {useMergedRefs, useOnEscapePress} from '../hooks'
import {useFocusTrap} from '../hooks/useFocusTrap'
import {useResizeObserver} from '../hooks/useResizeObserver'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import Portal from '../Portal'
import classes from './Dialog.module.css'
import {RenderPart} from '../internal/components/RenderPart'
import type {PartRenderProp} from '../internal/utils/renderPart'

// A new body can host dialogs before the previous body's dialogs unmount.
const dialogScrollLocks = new WeakMap<HTMLElement, {count: number}>()

const widthMap = {
  small: '296px',
  medium: '320px',
  large: '480px',
  xlarge: '640px',
} as const

export type DialogWidth = keyof typeof widthMap | Exclude<CSSProperties['width'], undefined>
export type DialogHeight = 'small' | 'large' | 'auto'
export type DialogPosition =
  | 'center'
  | 'left'
  | 'right'
  | ResponsiveValue<'left' | 'right' | 'bottom' | 'fullscreen' | 'center'>
export type DialogAlign = 'top' | 'center' | 'bottom'
export type DialogDismissReason = 'escape' | 'light-dismiss'

const isWidthMapKey = (width: DialogWidth): width is keyof typeof widthMap =>
  typeof width === 'string' && Object.hasOwn(widthMap, width)

const normalizeWidth = (width: DialogWidth): string | number => (typeof width === 'number' ? `${width}px` : width)

const defaultPosition = {
  narrow: 'center',
  regular: 'center',
}

// Minimum room needed for body content before forcing footer buttons into horizontal scroll.
const MIN_BODY_HEIGHT = 48

export type DialogFrameProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> & {
  'data-component'?: string
  role?: 'dialog' | 'alertdialog'
  width?: DialogWidth
  height?: DialogHeight
  position?: DialogPosition
  align?: DialogAlign
  initialFocusRef?: React.RefObject<HTMLElement | null>
  returnFocusRef?: React.RefObject<HTMLElement | null>
  hasFooter: boolean
  onDismiss: (reason: DialogDismissReason, event: Event) => void
  /** Element for the dialog. Defaults to `div`. */
  as?: React.ElementType
  /** Replaces the dialog element. */
  render?: PartRenderProp<React.HTMLAttributes<HTMLElement>, {open: true}>
}

/**
 * The modal shell shared by the configured `Dialog` and `Dialog.Popup`: portal, backdrop, focus trap,
 * Escape and backdrop dismissal, body scroll lock, and footer button layout.
 */
export const DialogFrame = React.forwardRef<HTMLDivElement, DialogFrameProps>(function DialogFrame(
  {
    'data-component': dataComponent = 'Dialog',
    role = 'dialog',
    width = 'xlarge',
    height = 'auto',
    position = defaultPosition,
    align,
    initialFocusRef,
    returnFocusRef,
    hasFooter,
    onDismiss,
    className,
    style,
    children,
    as,
    render,
    ...rest
  },
  forwardedRef,
) {
  const [lastMouseDownIsBackdrop, setLastMouseDownIsBackdrop] = useState<boolean>(false)
  const [footerButtonLayout, setFooterButtonLayout] = useState<'scroll' | 'wrap'>('wrap')
  const dialogRef = useRef<HTMLDivElement>(null)
  const mergedDialogRef = useMergedRefs(forwardedRef, dialogRef)
  const backdropRef = useRef<HTMLDivElement>(null)

  const onBackdropClick = useCallback(
    (event: React.MouseEvent) => {
      if (event.target === event.currentTarget && lastMouseDownIsBackdrop) {
        onDismiss('light-dismiss', event.nativeEvent)
      }
    },
    [onDismiss, lastMouseDownIsBackdrop],
  )

  useFocusTrap({
    containerRef: dialogRef,
    initialFocusRef,

    restoreFocusOnCleanUp: returnFocusRef?.current ? false : true,
    returnFocusRef,
  })

  useOnEscapePress(
    (event: KeyboardEvent) => {
      onDismiss('escape', event)
      event.preventDefault()
    },
    [onDismiss],
  )

  React.useEffect(() => {
    const body = document.body
    const scrollbarWidth = window.innerWidth - body.clientWidth
    const lock = dialogScrollLocks.get(body) ?? {count: 0}

    lock.count++
    dialogScrollLocks.set(body, lock)
    body.style.setProperty('--prc-dialog-scrollgutter', `${scrollbarWidth}px`)
    body.setAttribute('data-dialog-scroll-disabled', '')

    return () => {
      lock.count--
      if (lock.count === 0) {
        dialogScrollLocks.delete(body)
        body.style.removeProperty('--prc-dialog-scrollgutter')
        body.removeAttribute('data-dialog-scroll-disabled')
      }
    }
  }, [])

  const updateFooterButtonLayout = useCallback(() => {
    if (!hasFooter) {
      return
    }

    const dialogElement = dialogRef.current
    if (!(dialogElement instanceof HTMLElement)) {
      return
    }
    const bodyWrapper = dialogElement.querySelector(`.${classes.DialogOverflowWrapper}`)
    if (!(bodyWrapper instanceof HTMLElement)) {
      return
    }

    // We temporarily force "wrap" the footer layout so that the browser can calculate the body height -
    // when the footer is wrapping. This is instantaneous with what we set below (`dialogElement.setAttribute('data-footer-button-layout', newLayout)`).
    dialogElement.setAttribute('data-footer-button-layout', 'wrap')
    const bodyHeight = bodyWrapper.clientHeight

    const newLayout = bodyHeight >= MIN_BODY_HEIGHT ? 'wrap' : 'scroll'
    dialogElement.setAttribute('data-footer-button-layout', newLayout)

    setFooterButtonLayout(newLayout)
  }, [hasFooter])

  useResizeObserver(updateFooterButtonLayout, backdropRef)

  const positionDataAttributes =
    typeof position === 'string'
      ? {'data-position-regular': position}
      : Object.fromEntries(
          Object.entries(position).map(([key, value]) => {
            return [`data-position-${key}`, value]
          }),
        )

  return (
    <Portal>
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        ref={backdropRef}
        className={classes.Backdrop}
        {...positionDataAttributes}
        {...(align && {'data-align': align})}
        onClick={onBackdropClick}
        onMouseDown={(e: React.MouseEvent<HTMLDivElement>) => {
          setLastMouseDownIsBackdrop(e.target === e.currentTarget)
        }}
      >
        <RenderPart
          {...rest}
          ref={mergedDialogRef}
          role={role}
          aria-modal
          {...positionDataAttributes}
          {...(align && {'data-align': align})}
          data-width={isWidthMapKey(width) ? width : undefined}
          data-height={height}
          data-has-footer={hasFooter ? '' : undefined}
          data-footer-button-layout={hasFooter ? footerButtonLayout : undefined}
          className={clsx(className, classes.Dialog)}
          style={{
            ...style,
            ...(!isWidthMapKey(width) ? {'--dialog-width': normalizeWidth(width)} : {}),
          }}
          data-component={dataComponent}
          partOptions={{name: dataComponent, as, render, state: {open: true}}}
        >
          {children}
        </RenderPart>
      </div>
    </Portal>
  )
})
