import {clsx} from 'clsx'
import React, {forwardRef} from 'react'
import {Button, IconButton, type ButtonProps} from '../Button'
import {XIcon} from '@primer/octicons-react'
import {VisuallyHidden} from '../VisuallyHidden'
import {BannerContext} from '../internal/components/BannerContext'
import {useRenderPart, type PolymorphicRenderComponent, type PolymorphicRenderProps} from '../internal/utils/renderPart'
import {
  BannerRootImpl,
  BannerVisual,
  BannerContainer,
  BannerContent,
  type BannerRenderProps,
  type BannerState,
} from './BannerParts'
import classes from './Banner.module.css'

export type BannerVariant = 'critical' | 'info' | 'success' | 'upsell' | 'warning'

type BannerOwnProps = {
  /**
   * Provide an optional label to override the default name for the Banner
   * landmark region
   */
  'aria-label'?: string

  /**
   * Provide an optional className to add to the outermost element rendered by
   * the Banner
   */
  className?: string

  /**
   * Provide an optional description for the Banner. This should provide
   * supplemental information about the Banner
   */
  description?: React.ReactNode

  /**
   * Whether to hide the title visually. The title is still used as the
   * accessible name.
   *
   * @default false
   */
  hideTitle?: boolean

  /**
   * Provide a custom icon for the Banner. This is only available when `variant` is `info` or `upsell`
   * @deprecated Use `leadingVisual` instead
   */
  icon?: React.ReactNode

  /**
   * Provide a custom leading visual for info or upsell banners. Pass `null` or
   * `false` to omit the visual for any variant.
   */
  leadingVisual?: React.ReactNode

  /**
   * Optionally provide a handler to be called when the banner is dismissed.
   * Providing this prop will show a dismiss button.
   */
  onDismiss?: () => void

  /**
   * Provide an optional primary action for the Banner.
   */
  primaryAction?: React.ReactNode

  /**
   * Provide an optional secondary action for the Banner
   */
  secondaryAction?: React.ReactNode

  /**
   * The title for the Banner. This will be used as the accessible name and is
   * required unless `Banner.Title` is used as a child.
   */
  title?: React.ReactNode

  /**
   * Specify the type of the Banner
   *
   * @default 'info'
   */
  variant?: BannerVariant

  /**
   * Specify the layout of the Banner. Compact layout will reduce the padding.
   *
   * @default 'default'
   */
  layout?: 'default' | 'compact'

  /**
   * Override the responsive layout of the action buttons. 'inline' layout will
   * display the buttons inline with the title and description, while 'stacked'
   * layout will always render the buttons in a new row.
   *
   * @default 'default'
   */
  actionsLayout?: 'inline' | 'stacked' | 'default'

  /**
   * Full width banner specifically for use within confined spaces, such as dialogs, tables, cards, or boxes where available space is limited.
   *
   * @default false
   */
  flush?: boolean
}

export type BannerProps = BannerOwnProps & Omit<React.ComponentPropsWithoutRef<'section'>, keyof BannerOwnProps>

export type BannerPolymorphicProps<As extends React.ElementType = 'section'> = PolymorphicRenderProps<
  'section',
  BannerOwnProps,
  BannerRenderProps,
  BannerState,
  As
>

export const Banner = React.forwardRef<HTMLElement, BannerPolymorphicProps>(function Banner(
  {
    'aria-label': label,
    'aria-labelledby': labelledBy,
    children,
    className,
    description,
    hideTitle,
    icon,
    leadingVisual,
    onDismiss,
    primaryAction,
    secondaryAction,
    title,
    variant = 'info',
    actionsLayout = 'default',
    flush = false,
    ...rest
  },
  forwardRef,
) {
  const hasActions = primaryAction || secondaryAction
  const supportsCustomIcon = variant === 'info' || variant === 'upsell'
  const visual = leadingVisual ?? icon
  const showVisual = leadingVisual !== null && leadingVisual !== false

  return (
    <BannerRootImpl
      data-component="Banner"
      {...rest}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={className}
      onDismiss={onDismiss}
      data-has-actions={hasActions ? '' : undefined}
      data-title-hidden={hideTitle ? '' : undefined}
      hasActions={Boolean(hasActions)}
      hideTitle={hideTitle}
      variant={variant}
      actionsLayout={actionsLayout}
      ref={forwardRef}
      flush={flush}
    >
      {showVisual ? (
        <BannerVisual data-component="Banner.Icon" aria-hidden={undefined}>
          {visual && supportsCustomIcon ? visual : undefined}
        </BannerVisual>
      ) : null}
      <BannerContainer>
        <BannerContent>
          {title ? <BannerTitle>{title}</BannerTitle> : null}
          {description ? <BannerDescription>{description}</BannerDescription> : null}
          {children}
        </BannerContent>
        {hasActions ? <BannerActions primaryAction={primaryAction} secondaryAction={secondaryAction} /> : null}
      </BannerContainer>
      {onDismiss ? (
        <IconButton
          aria-label="Dismiss banner"
          onClick={onDismiss}
          className={classes.BannerDismiss}
          icon={XIcon}
          variant="invisible"
        />
      ) : null}
    </BannerRootImpl>
  )
}) as PolymorphicRenderComponent<'section', BannerOwnProps, BannerRenderProps, BannerState>

type HeadingElement = 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

type BannerTitleOwnProps = object

export type BannerTitleProps<As extends HeadingElement = 'h2'> = PolymorphicRenderProps<
  'h2',
  BannerTitleOwnProps,
  BannerRenderProps,
  BannerState,
  As
>

const defaultState: BannerState = {
  variant: 'info',
  layout: 'default',
  actionsLayout: 'default',
  flush: false,
  hideTitle: false,
  hasActions: false,
}

export const BannerTitle = forwardRef<HTMLHeadingElement, BannerTitleProps>(function BannerTitle(
  {as, render, className, id, ...props},
  ref,
) {
  const context = React.useContext(BannerContext)
  const titleId = id ?? context?.titleId

  const element = useRenderPart({
    partName: 'Banner.Title',
    defaultElement: 'h2',
    as,
    render,
    primerProps: {id: titleId, className: clsx(classes.BannerTitle, className), 'data-banner-title': ''},
    consumerProps: props,
    state: context?.state ?? defaultState,
    ref,
  })

  return context?.state.hideTitle ? <VisuallyHidden>{element}</VisuallyHidden> : element
}) as PolymorphicRenderComponent<'h2', BannerTitleOwnProps, BannerRenderProps, BannerState, HeadingElement>

export type BannerDescriptionProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  object,
  BannerRenderProps,
  BannerState,
  As
>

export const BannerDescription = forwardRef<HTMLDivElement, BannerDescriptionProps>(function BannerDescription(
  {as, render, className, ...props},
  ref,
) {
  const context = React.useContext(BannerContext)
  return useRenderPart({
    partName: 'Banner.Description',
    defaultElement: 'div',
    as,
    render,
    primerProps: {className: clsx('BannerDescription', className)},
    consumerProps: props,
    state: context?.state ?? defaultState,
    ref,
  })
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

type BannerActionsOwnProps = {
  /**
   * Configured primary action. Use children instead for authored order without responsive duplication.
   */
  primaryAction?: React.ReactNode
  /**
   * Configured secondary action. Use children instead for authored order without responsive duplication.
   */
  secondaryAction?: React.ReactNode
  /**
   * Class name applied to both responsive groups when using configured actions.
   * Not used when children provide the action layout.
   */
  actionGroupClassName?: string
}

export type BannerActionsProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  BannerActionsOwnProps,
  BannerRenderProps,
  BannerState,
  As
>

export const BannerActions = forwardRef<HTMLDivElement, BannerActionsProps>(function BannerActions(
  {as, render, className, children, primaryAction, secondaryAction, actionGroupClassName, ...props},
  ref,
) {
  const context = React.useContext(BannerContext)
  return useRenderPart({
    partName: 'Banner.Actions',
    defaultElement: 'div',
    as,
    render,
    primerProps: {
      className: clsx(classes.BannerActions, className),
      children: children ?? (
        <>
          <div className={clsx(classes.BannerActionsContainer, actionGroupClassName)} data-primary-action="trailing">
            {secondaryAction ?? null}
            {primaryAction ?? null}
          </div>
          <div className={clsx(classes.BannerActionsContainer, actionGroupClassName)} data-primary-action="leading">
            {primaryAction ?? null}
            {secondaryAction ?? null}
          </div>
        </>
      ),
    },
    consumerProps: props,
    state: context?.state ?? defaultState,
    ref,
  })
}) as PolymorphicRenderComponent<'div', BannerActionsOwnProps, BannerRenderProps, BannerState>

type BannerActionOwnProps = Omit<ButtonProps, keyof React.ComponentPropsWithRef<'button'> | 'variant' | 'as'>
export type BannerActionRenderProps = BannerRenderProps & React.ButtonHTMLAttributes<HTMLElement>
export type BannerPrimaryActionProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  BannerActionOwnProps,
  BannerActionRenderProps,
  BannerState,
  As
>

const BannerPrimaryAction = forwardRef<HTMLButtonElement, BannerPrimaryActionProps>(function BannerPrimaryAction(
  {as, render, className, ...props},
  ref,
) {
  const context = React.useContext(BannerContext)
  return useRenderPart<BannerActionRenderProps, BannerState>({
    partName: 'Banner.PrimaryAction',
    defaultElement: Button,
    as: render ? as : Button,
    render,
    primerProps: {
      className: clsx('BannerPrimaryAction', className),
      ...(!render ? {variant: 'default', as, 'data-component': 'Banner.PrimaryAction'} : {}),
    },
    consumerProps: props,
    state: context?.state ?? defaultState,
    ref,
  })
}) as PolymorphicRenderComponent<'button', BannerActionOwnProps, BannerActionRenderProps, BannerState>

BannerPrimaryAction.displayName = 'BannerPrimaryAction'

export type BannerSecondaryActionProps<As extends React.ElementType = 'button'> = BannerPrimaryActionProps<As>

const BannerSecondaryAction = forwardRef<HTMLButtonElement, BannerSecondaryActionProps>(function BannerSecondaryAction(
  {as, render, className, ...props},
  ref,
) {
  const context = React.useContext(BannerContext)
  return useRenderPart<BannerActionRenderProps, BannerState>({
    partName: 'Banner.SecondaryAction',
    defaultElement: Button,
    as: render ? as : Button,
    render,
    primerProps: {
      className: clsx('BannerPrimaryAction', className),
      ...(!render ? {variant: 'invisible', as, 'data-component': 'Banner.SecondaryAction'} : {}),
    },
    consumerProps: props,
    state: context?.state ?? defaultState,
    ref,
  })
}) as PolymorphicRenderComponent<'button', BannerActionOwnProps, BannerActionRenderProps, BannerState>

BannerSecondaryAction.displayName = 'BannerSecondaryAction'

export {BannerPrimaryAction, BannerSecondaryAction}
