import React from 'react'
import {clsx} from 'clsx'
import {AlertIcon, CheckCircleIcon, InfoIcon, StopIcon, XIcon} from '@primer/octicons-react'
import {IconButton} from '../Button/IconButton'
import buttonClasses from '../Button/ButtonBase.module.css'
import {useFeatureFlag} from '../FeatureFlags'
import {useId} from '../hooks/useId'
import {BannerContext, useBannerContext, type BannerState} from '../internal/components/BannerContext'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import {
  getRenderElementProps,
  useRenderPart,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import classes from './Banner.module.css'

export type {BannerState}

export type BannerRenderProps = React.HTMLAttributes<HTMLElement> & React.RefAttributes<HTMLElement>

type RootOwnProps = Partial<BannerState> & {
  /**
   * Existing dismissal notification used by Close. Does not insert a Close part or remove the root.
   */
  onDismiss?: () => void
}
export type BannerRootProps<As extends React.ElementType = 'section'> = PolymorphicRenderProps<
  'section',
  RootOwnProps,
  BannerRenderProps,
  BannerState,
  As
>

export const BannerRootImpl = React.forwardRef<HTMLElement, BannerRootProps>(function BannerRoot(
  {
    as,
    render,
    className,
    variant = 'info',
    layout = 'default',
    actionsLayout = 'default',
    flush = false,
    hideTitle = false,
    hasActions = false,
    onDismiss,
    'aria-label': label,
    'aria-labelledby': labelledBy,
    ...props
  },
  ref,
) {
  const titleId = useId()
  const centerHiddenTitleActions = useFeatureFlag('primer_react_banner_center_hidden_title_actions')
  const internalRef = React.useRef<HTMLElement>(null)
  const state = {variant, layout, actionsLayout, flush, hideTitle, hasActions}
  const renderAttributes = getRenderElementProps<React.AriaAttributes>(render)

  useDevOnlyEffect(() => {
    const root = internalRef.current
    const renderedLabel = root?.getAttribute('aria-label')
    const renderedLabelledBy = root?.getAttribute('aria-labelledby')
    const hasCustomName = renderedLabel || (renderedLabelledBy && renderedLabelledBy !== titleId)
    if (!root?.querySelector('[data-banner-title]') && !hasCustomName && !label && !labelledBy) {
      throw new Error(
        'Expected a title to be provided to the <Banner> component with the `title` prop or through `<Banner.Title>` but no title was found',
      )
    }
  }, [label, labelledBy, titleId])

  const element = useRenderPart({
    partName: 'Banner.Root',
    defaultElement: 'section',
    as,
    render,
    primerProps: {
      'aria-labelledby': labelledBy ?? (label || renderAttributes?.['aria-label'] ? undefined : titleId),
      'aria-label': labelledBy ? undefined : label,
      className: clsx(classes.Banner, className),
      tabIndex: -1,
      'data-variant': variant,
      'data-layout': layout,
      'data-actions-layout': actionsLayout,
      'data-flush': flush ? '' : undefined,
      'data-dismissible': onDismiss ? '' : undefined,
      'data-title-hidden': hideTitle ? '' : undefined,
      'data-has-actions': hasActions ? '' : undefined,
      'data-center-actions': centerHiddenTitleActions && hideTitle && hasActions ? '' : undefined,
    },
    consumerProps: props,
    state,
    ref,
    internalRef,
  })

  return <BannerContext.Provider value={{titleId, state, onDismiss}}>{element}</BannerContext.Provider>
})

export const BannerRoot = BannerRootImpl as PolymorphicRenderComponent<
  'section',
  RootOwnProps,
  BannerRenderProps,
  BannerState
>

type StructuralPartProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  object,
  BannerRenderProps,
  BannerState,
  As
>

export type BannerVisualProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>
export type BannerContainerProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>
export type BannerContentProps<As extends React.ElementType = 'div'> = StructuralPartProps<As>

const iconForVariant = {
  critical: <StopIcon />,
  info: <InfoIcon />,
  success: <CheckCircleIcon />,
  upsell: <InfoIcon />,
  warning: <AlertIcon />,
}

export const BannerVisual = React.forwardRef<HTMLDivElement, BannerVisualProps>(function BannerVisual(
  {as, render, className, children, ...props},
  ref,
) {
  const {state} = useBannerContext()
  return useRenderPart({
    partName: 'Banner.Visual',
    defaultElement: 'div',
    as,
    render,
    primerProps: {
      className: clsx(classes.BannerIcon, className),
      'aria-hidden': true,
      children: children === undefined ? iconForVariant[state.variant] : children,
    },
    consumerProps: props,
    state,
    ref,
  })
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

export const BannerContainer = React.forwardRef<HTMLDivElement, BannerContainerProps>(function BannerContainer(
  {as, render, className, ...props},
  ref,
) {
  const {state} = useBannerContext()
  return useRenderPart({
    partName: 'Banner.Container',
    defaultElement: 'div',
    as,
    render,
    primerProps: {className: clsx(classes.BannerContainer, className)},
    consumerProps: props,
    state,
    ref,
  })
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

export const BannerContent = React.forwardRef<HTMLDivElement, BannerContentProps>(function BannerContent(
  {as, render, className, ...props},
  ref,
) {
  const {state} = useBannerContext()
  return useRenderPart({
    partName: 'Banner.Content',
    defaultElement: 'div',
    as,
    render,
    primerProps: {className: clsx(classes.BannerContent, className)},
    consumerProps: props,
    state,
    ref,
  })
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

export type BannerCloseRenderProps = BannerRenderProps & React.ButtonHTMLAttributes<HTMLElement>
export type BannerCloseProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  object,
  BannerCloseRenderProps,
  BannerState,
  As
>

export const BannerClose = React.forwardRef<HTMLButtonElement, BannerCloseProps>(function BannerClose(
  {as, render, className, ...props},
  ref,
) {
  const {state, onDismiss} = useBannerContext()
  const labelledBy =
    props['aria-labelledby'] ?? getRenderElementProps<React.AriaAttributes>(render)?.['aria-labelledby']
  return useRenderPart<BannerCloseRenderProps, BannerState>({
    partName: 'Banner.Close',
    defaultElement: IconButton,
    as,
    render,
    primerProps: {
      className: clsx(buttonClasses.IconButton, classes.BannerDismiss, className),
      'aria-label': labelledBy ? undefined : 'Dismiss banner',
      onClick: () => onDismiss?.(),
      type: 'button',
      children: as || render ? <XIcon /> : undefined,
      ...{'data-component': 'Banner.Close'},
      ...(!as && !render ? {icon: XIcon, variant: 'invisible'} : {}),
    },
    consumerProps: props,
    state,
    ref,
  })
}) as PolymorphicRenderComponent<'button', object, BannerCloseRenderProps, BannerState>
