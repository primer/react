import React from 'react'
import {AlertIcon, CheckCircleIcon, InfoIcon, StopIcon, XIcon} from '@primer/octicons-react'
import {IconButton} from '../Button/IconButton'
import {useId} from '../hooks/useId'
import {BannerContext, useBannerContext, type BannerState} from '../internal/components/BannerContext'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import {usePart, type PolymorphicRenderComponent, type PolymorphicRenderProps} from '../internal/utils/renderPart'
import classes from './Banner.module.css'

export type {BannerState}

export type BannerRenderProps = React.HTMLAttributes<HTMLElement>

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
  forwardedRef,
) {
  const titleId = useId()
  const internalRef = React.useRef<HTMLElement>(null)
  const ref = useMergedRefs(forwardedRef, internalRef)
  const state = {
    variant,
    layout,
    actionsLayout,
    flush,
    hideTitle,
    hasActions,
  }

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

  const part = usePart('Banner.Root', {
    defaultElement: 'section',
    dataComponent: 'Banner',
    as,
    render,
    props,
  })

  return (
    <BannerContext.Provider value={{titleId, state, onDismiss}}>
      <part.Component
        {...part.getProps(
          incoming => ({
            'aria-labelledby': labelledBy ?? (label || incoming['aria-label'] ? undefined : titleId),
            'aria-label': labelledBy ? undefined : label,
            className: classes.Banner,
            tabIndex: -1,
            'data-variant': variant,
            'data-layout': layout,
            'data-actions-layout': actionsLayout,
            'data-flush': flush ? '' : undefined,
            'data-dismissible': onDismiss ? '' : undefined,
            'data-title-hidden': hideTitle ? '' : undefined,
            'data-has-actions': hasActions ? '' : undefined,
          }),
          state,
        )}
        ref={ref}
      />
    </BannerContext.Provider>
  )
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
  {as, render, children, ...props},
  ref,
) {
  const {state} = useBannerContext()
  const part = usePart('Banner.Visual', {
    defaultElement: 'div',
    as,
    render,
    props,
  })
  return (
    <part.Component
      {...part.getProps(
        {
          className: classes.BannerIcon,
          'aria-hidden': true,
          children: children === undefined ? iconForVariant[state.variant] : children,
        },
        state,
      )}
      ref={ref}
    />
  )
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

export const BannerContainer = React.forwardRef<HTMLDivElement, BannerContainerProps>(function BannerContainer(
  {as, render, ...props},
  ref,
) {
  const {state} = useBannerContext()
  const part = usePart('Banner.Container', {
    defaultElement: 'div',
    as,
    render,
    props,
  })
  return <part.Component {...part.getProps({className: classes.BannerContainer}, state)} ref={ref} />
}) as PolymorphicRenderComponent<'div', object, BannerRenderProps, BannerState>

export const BannerContent = React.forwardRef<HTMLDivElement, BannerContentProps>(function BannerContent(
  {as, render, ...props},
  ref,
) {
  const {state} = useBannerContext()
  const part = usePart('Banner.Content', {
    defaultElement: 'div',
    as,
    render,
    props,
  })
  return <part.Component {...part.getProps({className: classes.BannerContent}, state)} ref={ref} />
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
  {as, render, ...props},
  ref,
) {
  const {state, onDismiss} = useBannerContext()
  const part = usePart<BannerCloseRenderProps, BannerState>('Banner.Close', {
    defaultElement: IconButton,
    as,
    render,
    props,
  })
  const closeProps = part.getProps(
    incoming => ({
      className: classes.BannerDismiss,
      'aria-label': incoming['aria-labelledby'] ? undefined : 'Dismiss banner',
      onClick: () => onDismiss?.(),
      type: 'button',
      children: part.hasRender ? <XIcon /> : undefined,
    }),
    state,
  )

  if (part.hasRender) return <part.Component data-component="Banner.Close" {...closeProps} ref={ref} />
  // IconButton types its name as aria-label xor aria-labelledby. The defaults supply aria-label whenever aria-labelledby is absent.
  const iconButtonProps = closeProps as Omit<typeof closeProps, 'aria-labelledby'> & {'aria-label': string}
  return (
    <IconButton
      data-component="Banner.Close"
      {...iconButtonProps}
      ref={ref}
      as={as ?? 'button'}
      icon={XIcon}
      variant="invisible"
    />
  )
}) as PolymorphicRenderComponent<'button', object, BannerCloseRenderProps, BannerState>
