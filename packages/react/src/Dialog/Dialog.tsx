import React, {useCallback, useEffect, useRef, useState} from 'react'
import type {ButtonProps} from '../Button'
import type {DistributiveOmit} from '../utils/modern-polymorphic'
import {Button, IconButton} from '../Button'
import {useMergedRefs} from '../hooks'
import {XIcon} from '@primer/octicons-react'
import {useFocusZone} from '../hooks/useFocusZone'
import {FocusKeys} from '@primer/behaviors'
import {useId} from '../hooks/useId'
import {ScrollableRegion} from '../ScrollableRegion'
import {RenderPart} from '../internal/components/RenderPart'
import {
  forwardRenderPart,
  type PartRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import {mergeProps} from '../utils/mergeProps'

import classes from './Dialog.module.css'
import {clsx} from 'clsx'
import {useSlots} from '../hooks/useSlots'
import {DialogContext} from './DialogContext'
import {DialogFrame, type DialogAlign, type DialogHeight, type DialogPosition, type DialogWidth} from './DialogFrame'

export type {DialogWidth, DialogHeight} from './DialogFrame'

/* Dialog Version 2 */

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
  /**
   * Overrides the dialog element's `data-component` selector. Defaults to `Dialog`.
   */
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
  position?: DialogPosition

  /**
   * The vertical alignment of the dialog. Only applies when position is 'center' (the default).
   * top: positions the Dialog ~4rem from the top of the screen, horizontally centered
   * center: (default) vertically centers the Dialog on the screen
   * bottom: positions the Dialog near the bottom of the screen, horizontally centered
   */
  align?: DialogAlign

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

type DialogOwnProps = Omit<
  DialogProps,
  Exclude<keyof React.HTMLAttributes<HTMLDivElement>, 'title' | 'role' | 'className' | 'style'>
>
type DialogRenderProps = React.HTMLAttributes<HTMLElement>
type DialogRenderState = {open: true}

/**
 * `DialogProps` with `as` or `render`, which are mutually exclusive. The focus trap and the dialog's ARIA apply to the
 * rendered element. Props set on a `render` element override the dialog's, and an `aria-label` there replaces the title
 * as the dialog's name.
 */
// Dialog renders `title` itself, so an alternate target's native `title` attribute doesn't narrow it.
export type DialogPolymorphicProps<As extends React.ElementType = 'div'> = DistributiveOmit<
  PolymorphicRenderProps<'div', DialogOwnProps, DialogRenderProps, DialogRenderState, As>,
  'title'
> &
  Pick<DialogOwnProps, 'title'>

// The final signature is the one `React.ComponentProps` reads, so wrappers that `Omit` from it keep a single object type.
export type DialogComponent = PolymorphicRenderComponent<'div', DialogOwnProps, DialogRenderProps, DialogRenderState> &
  (<As extends React.ElementType = never>(props: DialogPolymorphicProps<As> & {as?: As}) => React.ReactElement | null) &
  ((
    props: DialogProps & {
      // `as` goes through the polymorphic signatures, so this one never pairs it with `render`.
      as?: never
      /**
       * Replaces the dialog element. The focus trap and the dialog's ARIA apply to it.
       */
      render?: PartRenderProp<DialogRenderProps, DialogRenderState>
      /**
       * The rendered dialog element.
       */
      ref?: React.Ref<HTMLDivElement>
    },
  ) => React.ReactElement | null)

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

const defaultFooterButtons: Array<DialogButtonProps> = []

const _Dialog = React.forwardRef<
  HTMLDivElement,
  React.PropsWithChildren<
    DialogProps & {as?: React.ElementType; render?: PartRenderProp<DialogRenderProps, DialogRenderState>}
  >
>((props, forwardedRef) => {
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
    position,
    align,
    returnFocusRef,
    initialFocusRef,
    className,
    style,
    children,
    'aria-describedby': ariaDescribedBy,
    ...rest
  } = props
  const dialogLabelId = useId()
  const dialogDescriptionId = useId()
  const contextValue = React.useMemo(() => ({dialogLabelId}), [dialogLabelId])
  const autoFocusedFooterButtonRef = useRef<HTMLButtonElement>(null)
  for (const footerButton of footerButtons) {
    if (footerButton.autoFocus) {
      // eslint-disable-next-line react-hooks/immutability
      footerButton.ref = autoFocusedFooterButtonRef
    }
  }
  const defaultedProps = {...props, title, subtitle, role, dialogLabelId, dialogDescriptionId}
  const onDismiss = useCallback(() => onClose('escape'), [onClose])
  const [slots, childrenWithoutSlots] = useSlots(children, {
    body: Dialog.Body,
    header: Dialog.Header,
    footer: Dialog.Footer,
  })

  const header = slots.header ?? (renderHeader ?? DefaultHeader)(defaultedProps)
  const body = slots.body ?? (renderBody ?? DefaultBody)({...defaultedProps, children: childrenWithoutSlots})
  const footer = slots.footer ?? (renderFooter ?? DefaultFooter)(defaultedProps)
  // Only reference the description when the default header or a custom renderer that receives its ID is used.
  const hasDescription =
    (!slots.header && Boolean(subtitle || renderHeader)) ||
    (!slots.body && Boolean(renderBody)) ||
    (!slots.footer && Boolean(renderFooter))
  const descriptionId = hasDescription ? dialogDescriptionId : undefined

  return (
    <DialogContext.Provider value={contextValue}>
      <DialogFrame
        {...rest}
        ref={forwardedRef}
        // The title names the dialog unless a `render` element sets `aria-label`; consumer descriptions are added to it.
        aria-labelledby={dialogLabelId}
        aria-describedby={[ariaDescribedBy, descriptionId].filter(Boolean).join(' ') || undefined}
        role={role}
        width={width}
        height={height}
        position={position}
        align={align}
        initialFocusRef={initialFocusRef ?? autoFocusedFooterButtonRef}
        returnFocusRef={returnFocusRef}
        hasFooter={footer != null}
        onDismiss={onDismiss}
        className={className}
        style={style}
        data-component={dataComponentProp ?? 'Dialog'}
      >
        {header}
        <ScrollableRegion aria-labelledby={dialogLabelId} className={classes.DialogOverflowWrapper}>
          {body}
        </ScrollableRegion>
        {footer}
      </DialogFrame>
    </DialogContext.Provider>
  )
})
_Dialog.displayName = 'Dialog'

type DialogPartRenderProps = React.HTMLAttributes<HTMLElement>
type DialogPartState = Record<string, never>
const partState: DialogPartState = {}

/**
 * Top section of the dialog. Renders a `div` by default; props and `ref` go to the rendered element.
 */
const Header = Object.assign(
  forwardRenderPart<'div', object, DialogPartRenderProps>(function Header(
    {as: Component = 'div', render, className, ...rest},
    forwardRef,
  ) {
    'use memo'
    return (
      <RenderPart
        {...rest}
        ref={forwardRef}
        className={clsx(className, classes.Header)}
        partOptions={{name: 'Dialog.Header', as: Component, render, state: partState}}
      />
    )
  }),
  {__SLOT__: Symbol('Dialog.Header')},
)
Header.displayName = 'Dialog.Header'

/**
 * Names the dialog. Renders an `h1` by default; props and `ref` go to the rendered element. Without an `id`, it uses
 * the dialog's label ID, which the dialog references with `aria-labelledby`.
 */
const Title = forwardRenderPart<'h1', object, DialogPartRenderProps>(function Title(
  {as: Component = 'h1', render, className, id, ...rest},
  forwardRef,
) {
  'use memo'
  const context = React.useContext(DialogContext)

  return (
    <RenderPart
      {...rest}
      ref={forwardRef}
      id={id ?? context?.dialogLabelId}
      className={clsx(className, classes.Title)}
      partOptions={{name: 'Dialog.Title', as: Component, render, state: partState}}
    />
  )
})
Title.displayName = 'Dialog.Title'

/**
 * Secondary heading. Renders an `h2` by default; props and `ref` go to the rendered element.
 */
const Subtitle = forwardRenderPart<'h2', object, DialogPartRenderProps>(function Subtitle(
  {as: Component = 'h2', render, className, ...rest},
  forwardRef,
) {
  'use memo'
  return (
    <RenderPart
      {...rest}
      ref={forwardRef}
      className={clsx(className, classes.Subtitle)}
      partOptions={{name: 'Dialog.Subtitle', as: Component, render, state: partState}}
    />
  )
})
Subtitle.displayName = 'Dialog.Subtitle'

/**
 * Main content of the dialog. Renders a `div` by default; props and `ref` go to the rendered element.
 */
const Body = Object.assign(
  forwardRenderPart<'div', object, DialogPartRenderProps>(function Body(
    {as: Component = 'div', render, className, ...rest},
    forwardRef,
  ) {
    'use memo'
    return (
      <RenderPart
        {...rest}
        ref={forwardRef}
        className={clsx(className, classes.Body)}
        partOptions={{name: 'Dialog.Body', as: Component, render, state: partState}}
      />
    )
  }),
  {__SLOT__: Symbol('Dialog.Body')},
)
Body.displayName = 'Dialog.Body'

/**
 * Bottom section of the dialog, usually holding `Dialog.Buttons`. Renders a `div` by default; props and `ref` go to
 * the rendered element.
 */
const Footer = Object.assign(
  forwardRenderPart<'div', object, DialogPartRenderProps>(function Footer(
    {as: Component = 'div', render, className, ...rest},
    forwardRef,
  ) {
    'use memo'
    return (
      <RenderPart
        {...rest}
        ref={forwardRef}
        className={clsx(className, classes.Footer)}
        partOptions={{name: 'Dialog.Footer', as: Component, render, state: partState}}
      />
    )
  }),
  {__SLOT__: Symbol('Dialog.Footer')},
)
Footer.displayName = 'Dialog.Footer'

/**
 * Renders a `Button` for each entry in `buttons`, with no wrapper element, so it takes no `as`, `render`, or `ref`.
 * Put it in `Dialog.Footer`. The button marked `autoFocus` receives focus when the dialog opens.
 */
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

type DialogCloseButtonOwnProps = {
  /**
   * Ignored. The close button always renders its icon.
   * @private
   */
  children?: React.ReactNode

  /**
   * Callback for closing the Dialog
   */
  onClose: () => void
}

type DialogCloseButtonRenderProps = Omit<React.ButtonHTMLAttributes<HTMLElement>, 'type'> & {
  type?: 'button' | 'submit' | 'reset'
}

export type DialogCloseButtonProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  DialogCloseButtonOwnProps,
  DialogCloseButtonRenderProps,
  DialogPartState,
  As
>

/**
 * Calls `onClose` when pressed. Renders an invisible `IconButton` labelled "Close" by default; props and `ref` go to
 * the button. With `render`, the supplied element gets `type="button"`, the click handler, and any `aria-label` or
 * `aria-labelledby`.
 */
const CloseButton = forwardRenderPart<'button', DialogCloseButtonOwnProps, DialogCloseButtonRenderProps>(
  function CloseButton(
    {
      as: Component = 'button',
      render,
      onClose,
      children: _children,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...rest
    },
    forwardedRef,
  ) {
    'use memo'
    if (render !== undefined) {
      return (
        <RenderPart
          {...mergeProps(
            {type: 'button' as const, onClick: onClose},
            {...rest, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy},
          )}
          ref={forwardedRef}
          partOptions={{name: 'Dialog.CloseButton', render, state: partState}}
        />
      )
    }

    const labelProps = ariaLabelledBy ? {'aria-labelledby': ariaLabelledBy} : {'aria-label': ariaLabel ?? 'Close'}
    return (
      <IconButton
        icon={XIcon}
        variant="invisible"
        {...mergeProps({onClick: onClose}, rest)}
        {...labelProps}
        ref={forwardedRef as React.Ref<HTMLButtonElement>}
        as={Component}
        data-component="Dialog.CloseButton"
      />
    )
  },
)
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

export const Dialog = Object.assign(_Dialog as DialogComponent, {
  Header,
  Title,
  Subtitle,
  Body,
  Footer,
  Buttons,
  CloseButton,
})
