import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from 'react'
import type {ButtonProps} from '../Button'
import {Button, IconButton} from '../Button'
import {useMergedRefs, useOnEscapePress} from '../hooks'
import {useFocusTrap} from '../hooks/useFocusTrap'
import {XIcon} from '@primer/octicons-react'
import {useFocusZone} from '../hooks/useFocusZone'
import {FocusKeys} from '@primer/behaviors'
import Portal from '../Portal'
import {useId} from '../hooks/useId'
import {ScrollableRegion} from '../ScrollableRegion'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

import classes from './Dialog.module.css'
import {clsx} from 'clsx'
import {useSlots} from '../hooks/useSlots'
import {useResizeObserver} from '../hooks/useResizeObserver'
import {DialogContext} from './DialogContext'
import {useRegisterId, useRegisteredId} from '../internal/hooks/useRegisteredId'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {mergeIdRefs, resolveLabelledBy} from '../internal/utils/idRefs'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'

/* Dialog Version 2 */

/**
 * Ref count for data-dialog-scroll-disabled attribute management.
 * Tracks how many dialogs are currently open to know when to remove the attribute.
 * This is client-only: it is only accessed inside useEffect, which never runs on the server.
 */
let dialogScrollDisabledCount = 0

/**
 * Props that characterize a button to be rendered into the footer of
 * a Dialog.
 */
export type DialogButtonProps = Omit<ButtonProps, 'content'> & {
  /**
   * The variant of Button to use
   */
  buttonType?: 'default' | 'primary' | 'danger' | 'normal'

  /**
   * The Button's inner text
   */
  content: React.ReactNode

  /**
   * If true, and if this is the only button with autoFocus set to true,
   * focus this button automatically when the dialog appears.
   */
  autoFocus?: boolean

  /**
   * A reference to the rendered Button’s DOM node, used together with
   * `autoFocus` for `focusTrap`’s `initialFocus`.
   */
  ref?: React.RefObject<HTMLButtonElement | null>
}

/**
 * Props to customize the rendering of the Dialog.
 */
export interface DialogProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'role'> {
  'data-component'?: string
  /**
   * Title of the Dialog. Also serves as the aria-label for this Dialog.
   *
   * @default 'Dialog'
   */
  title?: React.ReactNode

  /**
   * The Dialog's subtitle. Optional. Rendered below the title in smaller
   * type with less contrast. Also serves as the aria-describedby for this
   * Dialog.
   */
  subtitle?: React.ReactNode

  /**
   * Provide a custom renderer for the dialog header. This content is
   * rendered directly into the dialog body area, full bleed from edge
   * to edge, top to the start of the body element.
   *
   * Warning: using a custom renderer may violate Primer UX principles.
   */
  renderHeader?: React.FunctionComponent<React.PropsWithChildren<DialogHeaderProps>>

  /**
   * Provide a custom render function for the dialog body. This content is
   * rendered directly into the dialog body area, full bleed from edge to
   * edge, header to footer.
   *
   * Warning: using a custom renderer may violate Primer UX principles.
   */
  renderBody?: React.FunctionComponent<React.PropsWithChildren<DialogProps>>

  /**
   * Provide a custom render function for the dialog footer. This content is
   * rendered directly into the dialog footer area, full bleed from edge to
   * edge, end of the body element to bottom.
   *
   * Warning: using a custom renderer may violate Primer UX principles.
   */
  renderFooter?: React.FunctionComponent<React.PropsWithChildren<DialogProps>>

  /**
   * Specifies the buttons to be rendered in the Dialog footer.
   */
  footerButtons?: DialogButtonProps[]

  /**
   * This method is invoked when a gesture to close the dialog is used (either
   * an Escape key press, clicking the backdrop, or clicking the "X" in the top-right corner). The
   * gesture argument indicates the gesture that was used to close the dialog
   * ('close-button' or 'escape').
   */
  onClose: (gesture: 'close-button' | 'escape') => void

  /**
   * The ARIA role to assign to this dialog. See
   * [dialog modal](https://www.w3.org/TR/wai-aria-practices-1.1/#dialog_modal) and
   * [alert dialog](https://www.w3.org/TR/wai-aria-practices-1.1/#alertdialog).
   *
   * @default 'dialog'
   */
  role?: 'dialog' | 'alertdialog'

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
   * @default 'xlarge'
   */
  width?: DialogWidth

  /**
   * The height of the dialog.
   * small: 296x480
   * large: 480x640
   * auto: variable based on contents
   *
   * @default 'auto'
   */
  height?: DialogHeight

  /**
   * The position of the dialog
   *
   * @default {narrow: 'center', regular: 'center'}
   */
  position?: 'center' | 'left' | 'right' | ResponsiveValue<'left' | 'right' | 'bottom' | 'fullscreen' | 'center'>

  /**
   * The vertical alignment of the dialog. Only applies when position is 'center' (the default).
   * top: positions the Dialog ~4rem from the top of the screen, horizontally centered
   * center: (default) vertically centers the Dialog on the screen
   * bottom: positions the Dialog near the bottom of the screen, horizontally centered
   */
  align?: 'top' | 'center' | 'bottom'

  /**
   * Return focus to this element when the Dialog closes,
   * instead of the element that had focus immediately before the Dialog opened
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>

  /**
   * The element to focus when the Dialog opens
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>

  /**
   * Additional class names to apply to the dialog
   */
  className?: string
  /**
   * Additional styles to apply to the dialog
   */
  style?: React.CSSProperties
}

/**
 * Props that are passed to a component that serves as a dialog header
 */
export interface DialogHeaderProps extends DialogProps {
  /**
   * ID of the element that will be used as the `aria-labelledby` attribute on the
   * dialog. This ID should be set to the element that renders the dialog's title.
   */
  dialogLabelId: string

  /**
   * ID of the element that will be used as the `aria-describedby` attribute on the
   * dialog. This ID should be set to the element that renders the dialog's subtitle.
   */
  dialogDescriptionId: string
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const heightMap = {
  small: '480px',
  large: '640px',
  auto: 'auto',
} as const

const widthMap = {
  small: '296px',
  medium: '320px',
  large: '480px',
  xlarge: '640px',
} as const

export type DialogWidth = keyof typeof widthMap | Exclude<CSSProperties['width'], undefined>
export type DialogHeight = keyof typeof heightMap

const isWidthMapKey = (width: DialogWidth): width is keyof typeof widthMap =>
  typeof width === 'string' && Object.hasOwn(widthMap, width)

const normalizeWidth = (width: DialogWidth): string | number => (typeof width === 'number' ? `${width}px` : width)

const DefaultHeader: React.FC<React.PropsWithChildren<DialogHeaderProps>> = ({
  dialogLabelId,
  title,
  subtitle,
  dialogDescriptionId,
  onClose,
}) => {
  const onCloseClick = useCallback(() => {
    onClose('close-button')
  }, [onClose])
  const onCloseKeyDown = useCallback<React.KeyboardEventHandler>(
    event => {
      if (event.key === 'Escape') {
        // When the close button is focused its tooltip is open, and the
        // tooltip's own Escape handler (registered on `document`) would
        // otherwise swallow this keypress. Handle Escape here and stop it from
        // reaching the document-level handler so the dialog closes on the first
        // press while keeping the tooltip fully functional.
        event.stopPropagation()
        onClose('escape')
      }
    },
    [onClose],
  )
  return (
    <Dialog.Header>
      <div className={classes.HeaderInner}>
        <div className={classes.HeaderContent}>
          <Dialog.Title id={dialogLabelId}>{title ?? 'Dialog'}</Dialog.Title>
          {subtitle && <Dialog.Subtitle id={dialogDescriptionId}>{subtitle}</Dialog.Subtitle>}
        </div>
        <Dialog.CloseButton onClose={onCloseClick} onKeyDown={onCloseKeyDown} />
      </div>
    </Dialog.Header>
  )
}
const DefaultBody: React.FC<React.PropsWithChildren<DialogProps>> = ({children}) => {
  return <Dialog.Body>{children}</Dialog.Body>
}
const DefaultFooter: React.FC<React.PropsWithChildren<DialogProps>> = ({footerButtons}) => {
  const {containerRef: footerRef} = useFocusZone({
    bindKeys: FocusKeys.ArrowHorizontal | FocusKeys.Tab,
    focusInStrategy: 'closest',
  })
  return footerButtons ? (
    <Dialog.Footer ref={footerRef as React.RefObject<HTMLDivElement>}>
      <Dialog.Buttons buttons={footerButtons} />
    </Dialog.Footer>
  ) : null
}

const defaultPosition = {
  narrow: 'center',
  regular: 'center',
}

const defaultFooterButtons: Array<DialogButtonProps> = []
// Minimum room needed for body content before forcing footer buttons into horizontal scroll.
const MIN_BODY_HEIGHT = 48

const _Dialog = React.forwardRef<HTMLDivElement, React.PropsWithChildren<DialogProps>>((props, forwardedRef) => {
  const {
    'data-component': dataComponentProp,
    title = 'Dialog',
    subtitle = '',
    renderHeader,
    renderBody,
    renderFooter,
    onClose,
    role = 'dialog',
    width = 'xlarge',
    height = 'auto',
    footerButtons = defaultFooterButtons,
    position = defaultPosition,
    align,
    returnFocusRef,
    initialFocusRef,
    className,
    style,
    children,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...rest
  } = props
  const dialogLabelId = useId()
  const dialogDescriptionId = useId()
  const consistentIdReferences = useConsistentIdReferences()
  const autoFocusedFooterButtonRef = useRef<HTMLButtonElement>(null)
  for (const footerButton of footerButtons) {
    if (footerButton.autoFocus) {
      // eslint-disable-next-line react-hooks/immutability
      footerButton.ref = autoFocusedFooterButtonRef
    }
  }
  const [lastMouseDownIsBackdrop, setLastMouseDownIsBackdrop] = useState<boolean>(false)
  const [footerButtonLayout, setFooterButtonLayout] = useState<'scroll' | 'wrap'>('wrap')
  const defaultedProps = {...props, title, subtitle, role, dialogLabelId, dialogDescriptionId}
  const onBackdropClick = useCallback(
    (e: SyntheticEvent) => {
      if (e.target === e.currentTarget && lastMouseDownIsBackdrop) {
        onClose('escape')
      }
    },
    [onClose, lastMouseDownIsBackdrop],
  )
  const [slots, childrenWithoutSlots] = useSlots(children, {
    body: Dialog.Body,
    header: Dialog.Header,
    footer: Dialog.Footer,
  })

  const dialogRef = useRef<HTMLDivElement>(null)
  const mergedDialogRef = useMergedRefs(forwardedRef, dialogRef)
  const backdropRef = useRef<HTMLDivElement>(null)

  useFocusTrap({
    containerRef: dialogRef,
    initialFocusRef: initialFocusRef ?? autoFocusedFooterButtonRef,
    // eslint-disable-next-line react-hooks/refs
    restoreFocusOnCleanUp: returnFocusRef?.current ? false : true,
    returnFocusRef,
  })

  useOnEscapePress(
    (event: KeyboardEvent) => {
      onClose('escape')
      event.preventDefault()
    },
    [onClose],
  )

  React.useEffect(() => {
    const scrollbarWidth = window.innerWidth - document.body.clientWidth

    dialogScrollDisabledCount++
    document.body.style.setProperty('--prc-dialog-scrollgutter', `${scrollbarWidth}px`)
    document.body.setAttribute('data-dialog-scroll-disabled', '')

    return () => {
      dialogScrollDisabledCount--
      if (dialogScrollDisabledCount === 0) {
        document.body.style.removeProperty('--prc-dialog-scrollgutter')
        document.body.removeAttribute('data-dialog-scroll-disabled')
      }
    }
  }, [])

  const header = slots.header ?? (renderHeader ?? DefaultHeader)(defaultedProps)
  const body = slots.body ?? (renderBody ?? DefaultBody)({...defaultedProps, children: childrenWithoutSlots})
  const footer = slots.footer ?? (renderFooter ?? DefaultFooter)(defaultedProps)
  const hasFooter = footer != null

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

  // A composed `Dialog.Header` may omit `Dialog.Title` or `Dialog.Subtitle`, so it only references them once they
  // register. Title and Subtitle register only when that changes the reference, so default headers don't re-render.
  const [registeredTitleId, registerTitle] = useRegisteredId()
  const [registeredSubtitleId, registerSubtitle] = useRegisteredId()
  const hasComposedHeader = Boolean(slots.header)
  const labelId = registeredTitleId ?? (hasComposedHeader ? undefined : dialogLabelId)
  const hasSubtitleProp = !hasComposedHeader && Boolean(subtitle)
  // Custom renderers receive `dialogDescriptionId` and can put it on any element, so check that one rendered.
  const [hasDescriptionElement, setHasDescriptionElement] = useState(false)
  useIsomorphicLayoutEffect(() => {
    if (hasSubtitleProp) return
    setHasDescriptionElement(Boolean(dialogRef.current?.ownerDocument.getElementById(dialogDescriptionId)))
  })
  const descriptionId =
    registeredSubtitleId ?? (hasSubtitleProp || hasDescriptionElement ? dialogDescriptionId : undefined)
  const labelledBy = consistentIdReferences
    ? resolveLabelledBy({'aria-label': rest['aria-label'], 'aria-labelledby': ariaLabelledBy}, labelId)
    : // primer_react_consistent_id_references off: consumer labelling isn't forwarded
      labelId
  const regionLabelProps = consistentIdReferences
    ? labelledBy
      ? {'aria-labelledby': labelledBy}
      : {'aria-label': rest['aria-label'] as string}
    : // primer_react_consistent_id_references off: consumer labelling isn't forwarded
      {'aria-labelledby': dialogLabelId}
  const describedBy = consistentIdReferences
    ? mergeIdRefs(ariaDescribedBy, descriptionId)
    : // primer_react_consistent_id_references off: a consumer aria-describedby isn't forwarded
      descriptionId
  // primer_react_consistent_id_references off: HTML attributes aren't forwarded
  const forwardedProps = consistentIdReferences ? rest : {}
  const contextValue = useMemo(
    () => ({
      titleId: dialogLabelId,
      subtitleId: dialogDescriptionId,
      hasComposedHeader,
      registerTitle,
      registerSubtitle,
    }),
    [dialogLabelId, dialogDescriptionId, hasComposedHeader, registerTitle, registerSubtitle],
  )

  const dataComponent = dataComponentProp ?? 'Dialog'
  return (
    <DialogContext.Provider value={contextValue}>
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
          <div
            {...forwardedProps}
            ref={mergedDialogRef}
            role={role}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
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
          >
            {header}
            <ScrollableRegion {...regionLabelProps} className={classes.DialogOverflowWrapper}>
              {body}
            </ScrollableRegion>
            {footer}
          </div>
        </div>
      </Portal>
    </DialogContext.Provider>
  )
})
_Dialog.displayName = 'Dialog'

type StyledHeaderProps = React.ComponentProps<'div'>

const Header = React.forwardRef<HTMLDivElement, StyledHeaderProps>(function Header({className, ...rest}, forwardRef) {
  return <div ref={forwardRef} className={clsx(className, classes.Header)} {...rest} data-component="Dialog.Header" />
}) as PolymorphicForwardRefComponent<'div', StyledHeaderProps>
Header.displayName = 'Dialog.Header'

type StyledTitleProps = React.ComponentProps<'h1'>

const Title = React.forwardRef<HTMLHeadingElement, StyledTitleProps>(function Title(
  {className, id, ...rest},
  forwardRef,
) {
  const context = useContext(DialogContext)
  const consistentIdReferences = useConsistentIdReferences()
  const titleId = consistentIdReferences
    ? (id ?? context?.titleId)
    : // primer_react_consistent_id_references off: a composed title doesn't label the dialog
      id
  useRegisterId(
    consistentIdReferences && context && (context.hasComposedHeader || titleId !== context.titleId)
      ? context.registerTitle
      : undefined,
    titleId,
  )
  return (
    // eslint-disable-next-line jsx-a11y/heading-has-content
    <h1
      ref={forwardRef}
      className={clsx(className, classes.Title)}
      {...rest}
      id={titleId}
      data-component="Dialog.Title"
    />
  )
})
Title.displayName = 'Dialog.Title'

type StyledSubtitleProps = React.ComponentProps<'h2'>

const Subtitle = React.forwardRef<HTMLHeadingElement, StyledSubtitleProps>(function Subtitle(
  {className, id, ...rest},
  forwardRef,
) {
  const context = useContext(DialogContext)
  const consistentIdReferences = useConsistentIdReferences()
  const subtitleId = consistentIdReferences
    ? (id ?? context?.subtitleId)
    : // primer_react_consistent_id_references off: a composed subtitle doesn't describe the dialog
      id
  useRegisterId(
    consistentIdReferences && context && (context.hasComposedHeader || subtitleId !== context.subtitleId)
      ? context.registerSubtitle
      : undefined,
    subtitleId,
  )
  return (
    // eslint-disable-next-line jsx-a11y/heading-has-content
    <h2
      ref={forwardRef}
      className={clsx(className, classes.Subtitle)}
      {...rest}
      id={subtitleId}
      data-component="Dialog.Subtitle"
    />
  )
})
Subtitle.displayName = 'Dialog.Subtitle'

type StyledBodyProps = React.ComponentProps<'div'>

const Body = React.forwardRef<HTMLDivElement, StyledBodyProps>(function Body({className, ...rest}, forwardRef) {
  return <div ref={forwardRef} className={clsx(className, classes.Body)} {...rest} data-component="Dialog.Body" />
}) as PolymorphicForwardRefComponent<'div', StyledBodyProps>

Body.displayName = 'Dialog.Body'

type StyledFooterProps = React.ComponentProps<'div'>

const Footer = React.forwardRef<HTMLDivElement, StyledFooterProps>(function Footer({className, ...rest}, forwardRef) {
  return <div ref={forwardRef} className={clsx(className, classes.Footer)} {...rest} data-component="Dialog.Footer" />
}) as PolymorphicForwardRefComponent<'div', StyledFooterProps>
Footer.displayName = 'Dialog.Footer'

const Buttons: React.FC<
  React.PropsWithChildren<{
    /**
     * The buttons to render in the Dialog footer.
     */
    buttons: DialogButtonProps[]
  }>
> = ({buttons}) => {
  const providedButtonRef = buttons.find(button => button.autoFocus)?.ref
  const autoFocusRef = useRef<HTMLButtonElement>(null)
  const mergedRef = useMergedRefs(autoFocusRef, providedButtonRef)
  let autoFocusCount = 0
  const [hasRendered, setHasRendered] = useState(0)
  useEffect(() => {
    // hack to work around dialogs originating from other focus traps.
    if (hasRendered === 1) {
      autoFocusRef.current?.focus()
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect, react-you-might-not-need-an-effect/no-derived-state
      setHasRendered(hasRendered + 1)
    }
  }, [hasRendered])

  return (
    <>
      {buttons.map((dialogButtonProps, index) => {
        const {content, buttonType = 'default', autoFocus = false, ...buttonProps} = dialogButtonProps
        return (
          <Button
            key={index}
            data-component="Dialog.FooterButton"
            {...buttonProps}
            // 'normal' value is equivalent to 'default', this is used for backwards compatibility
            variant={buttonType === 'normal' ? 'default' : buttonType}
            ref={autoFocus && autoFocusCount === 0 ? (autoFocusCount++, mergedRef) : null}
          >
            {content}
          </Button>
        )
      })}
    </>
  )
}

export type DialogCloseButtonProps = Omit<React.ComponentPropsWithoutRef<'button'>, 'children' | 'onClick'> & {
  /**
   * Callback for closing the Dialog
   */
  onClose: () => void

  /**
   * Handle key presses on the close button.
   */
  onKeyDown?: React.KeyboardEventHandler
}

const CloseButton = React.forwardRef<HTMLButtonElement, DialogCloseButtonProps>(function CloseButton(
  {onClose, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest},
  forwardRef,
) {
  const consistentIdReferences = useConsistentIdReferences()
  const labelProps = ariaLabelledBy ? {'aria-labelledby': ariaLabelledBy} : {'aria-label': ariaLabel ?? 'Close'}
  const forwardedProps = consistentIdReferences
    ? {...rest, ...labelProps}
    : // primer_react_consistent_id_references off: only onKeyDown is forwarded, and the label is always "Close"
      {onKeyDown: rest.onKeyDown, 'aria-label': 'Close'}
  return (
    <IconButton
      icon={XIcon}
      variant="invisible"
      {...forwardedProps}
      ref={forwardRef}
      onClick={onClose}
      data-component="Dialog.CloseButton"
    />
  )
})
CloseButton.displayName = 'Dialog.CloseButton'

/**
 * A dialog is a type of overlay that can be used for confirming actions, asking
 * for disambiguation, and presenting small forms. They generally allow the user
 * to focus on a quick task without having to navigate to a different page.
 *
 * Dialogs appear in the page after a direct user interaction. Don't show dialogs
 * on page load or as system alerts.
 *
 * Dialogs appear centered in the page, with a visible backdrop that dims the rest
 * of the window for focus.
 *
 * All dialogs have a title and a close button.
 *
 * Dialogs are modal. Dialogs can be dismissed by clicking on the close button,
 * pressing the escape key, or by interacting with another button in the dialog.
 * To avoid losing information and missing important messages, clicking outside
 * of the dialog will not close it.
 *
 * The sub components provided (e.g. Header, Title, etc.) are available for custom
 * renderers only. They are not intended to be used otherwise.
 */

Header.__SLOT__ = Symbol('Dialog.Header')
Footer.__SLOT__ = Symbol('Dialog.Footer')
Body.__SLOT__ = Symbol('Dialog.Body')

export const Dialog = Object.assign(_Dialog, {
  Header,
  Title,
  Subtitle,
  Body,
  Footer,
  Buttons,
  CloseButton,
})
