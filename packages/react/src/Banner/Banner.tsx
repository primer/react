import {clsx} from 'clsx'
import React, {forwardRef} from 'react'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import {AlertIcon, InfoIcon, StopIcon, CheckCircleIcon, XIcon} from '@primer/octicons-react'
import {Button, IconButton, type ButtonProps} from '../Button'
import {VisuallyHidden} from '../VisuallyHidden'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {useId} from '../hooks/useId'
import {useRegisterId, useRegisteredId, type RegisterId} from '../internal/hooks/useRegisteredId'
import {resolveLabelledBy} from '../internal/utils/idRefs'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'
import classes from './Banner.module.css'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

export type BannerVariant = 'critical' | 'info' | 'success' | 'upsell' | 'warning'

type BannerContextValue = {
  titleId: string
  registerTitle: RegisterId
}

const BannerContext = React.createContext<BannerContextValue | undefined>(undefined)

export type BannerProps = React.ComponentPropsWithoutRef<'section'> & {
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
   * Provide a custom leading visual for the Banner. This is only available when `variant` is `info` or `upsell`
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

const iconForVariant: Record<BannerVariant, React.ReactNode> = {
  critical: <StopIcon />,
  info: <InfoIcon />,
  success: <CheckCircleIcon />,
  upsell: <InfoIcon />,
  warning: <AlertIcon />,
}

export const Banner = React.forwardRef<HTMLElement, BannerProps>(function Banner(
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
  const dismissible = !!onDismiss
  const hasActions = primaryAction || secondaryAction
  const bannerRef = React.useRef<HTMLElement>(null)
  const ref = useMergedRefs(forwardRef, bannerRef)
  const supportsCustomIcon = variant === 'info' || variant === 'upsell'
  const titleId = useId()
  // A composed `Banner.Title` can set its own id, so follow the id it renders with.
  const [registeredTitleId, registerTitle] = useRegisteredId()
  const consistentIdReferences = useConsistentIdReferences()

  const visual = leadingVisual ?? icon

  useDevOnlyEffect(() => {
    if (title) {
      return
    }

    const {current: banner} = bannerRef
    if (!banner) {
      return
    }

    const hasTitle = banner.querySelector('[data-banner-title]')
    if (!hasTitle) {
      throw new Error(
        'Expected a title to be provided to the <Banner> component with the `title` prop or through `<Banner.Title>` but no title was found',
      )
    }
  }, [title])

  return (
    <BannerContext.Provider value={{titleId, registerTitle}}>
      <section
        data-component="Banner"
        {...rest}
        aria-labelledby={resolveLabelledBy(
          {'aria-label': label, 'aria-labelledby': labelledBy},
          consistentIdReferences
            ? (registeredTitleId ?? titleId)
            : // primer_react_consistent_id_references off: the label doesn't follow a consumer id on Banner.Title
              titleId,
        )}
        aria-label={labelledBy ? undefined : label}
        className={clsx(className, classes.Banner)}
        data-dismissible={onDismiss ? '' : undefined}
        data-has-actions={hasActions ? '' : undefined}
        data-title-hidden={hideTitle ? '' : undefined}
        data-variant={variant}
        data-actions-layout={actionsLayout}
        tabIndex={-1}
        ref={ref}
        data-layout={rest.layout || 'default'}
        data-flush={flush ? '' : undefined}
      >
        <div data-component="Banner.Icon" className={classes.BannerIcon}>
          {visual && supportsCustomIcon ? visual : iconForVariant[variant]}
        </div>
        <div className={classes.BannerContainer}>
          <div data-component="Banner.Content" className={classes.BannerContent}>
            {title ? (
              hideTitle ? (
                <VisuallyHidden>
                  <BannerTitle>{title}</BannerTitle>
                </VisuallyHidden>
              ) : (
                <BannerTitle>{title}</BannerTitle>
              )
            ) : null}
            {description ? <BannerDescription>{description}</BannerDescription> : null}
            {children}
          </div>
          {hasActions ? <BannerActions primaryAction={primaryAction} secondaryAction={secondaryAction} /> : null}
        </div>
        {dismissible ? (
          <IconButton
            aria-label="Dismiss banner"
            onClick={onDismiss}
            className={classes.BannerDismiss}
            icon={XIcon}
            variant="invisible"
          />
        ) : null}
      </section>
    </BannerContext.Provider>
  )
})

type HeadingElement = 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

export type BannerTitleProps<As extends HeadingElement> = {
  /**
   * The heading element to render the title as.
   *
   * @default 'h2'
   */
  as?: As

  /**
   * Class name(s) for custom styling.
   */
  className?: string
} & React.ComponentPropsWithoutRef<As extends 'h2' ? 'h2' : As>

export function BannerTitle<As extends HeadingElement>(props: BannerTitleProps<As>) {
  const {as: Heading = 'h2', className, children, id, ...rest} = props
  const context = React.useContext(BannerContext)
  const titleId = id ?? context?.titleId
  useRegisterId(context?.registerTitle, titleId)

  return (
    <Heading
      {...rest}
      id={titleId}
      className={clsx(className, classes.BannerTitle)}
      data-component="Banner.Title"
      data-banner-title=""
    >
      {children}
    </Heading>
  )
}

export type BannerDescriptionProps = React.ComponentPropsWithoutRef<'div'>

export function BannerDescription({children, className, ...rest}: BannerDescriptionProps) {
  return (
    <div {...rest} className={clsx('BannerDescription', className)} data-component="Banner.Description">
      {children}
    </div>
  )
}

export type BannerActionsProps = {
  primaryAction?: React.ReactNode
  secondaryAction?: React.ReactNode
}

export function BannerActions({primaryAction, secondaryAction}: BannerActionsProps) {
  return (
    <div className={classes.BannerActions} data-component="Banner.Actions">
      <div className={classes.BannerActionsContainer} data-primary-action="trailing">
        {secondaryAction ?? null}
        {primaryAction ?? null}
      </div>
      <div className={classes.BannerActionsContainer} data-primary-action="leading">
        {primaryAction ?? null}
        {secondaryAction ?? null}
      </div>
    </div>
  )
}

export type BannerPrimaryActionProps = Omit<ButtonProps, 'variant'>

const BannerPrimaryAction = forwardRef(({children, className, ...rest}, forwardedRef) => {
  return (
    <Button
      data-component="Banner.PrimaryAction"
      ref={forwardedRef}
      className={clsx('BannerPrimaryAction', className)}
      variant="default"
      {...rest}
    >
      {children}
    </Button>
  )
}) as PolymorphicForwardRefComponent<'button', BannerPrimaryActionProps>

BannerPrimaryAction.displayName = 'BannerPrimaryAction'

export type BannerSecondaryActionProps = Omit<ButtonProps, 'variant'>

const BannerSecondaryAction = forwardRef(({children, className, ...rest}, forwardedRef) => {
  return (
    <Button
      data-component="Banner.SecondaryAction"
      ref={forwardedRef}
      className={clsx('BannerPrimaryAction', className)}
      variant="invisible"
      {...rest}
    >
      {children}
    </Button>
  )
}) as PolymorphicForwardRefComponent<'button', BannerSecondaryActionProps>

BannerSecondaryAction.displayName = 'BannerSecondaryAction'

export {BannerPrimaryAction, BannerSecondaryAction}
