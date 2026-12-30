import React from 'react'
import {clsx} from 'clsx'
import {AlertIcon, CheckCircleIcon, InfoIcon, StopIcon, XIcon} from '@primer/octicons-react'
import {IconButton} from '../../Button/IconButton'
import {Tooltip} from '../../TooltipV2/Tooltip'
import {TooltipContext} from '../../TooltipV2/TooltipContext'
import {TooltipContext as TooltipContextV1} from '../../Tooltip/TooltipContext'
import {useId} from '../../hooks/useId'
import {BannerContext, useBannerContext, type BannerState} from './BannerContext'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {useDevOnlyEffect} from '../../internal/hooks/useDevOnlyEffect'
import {warning} from '../../utils/warning'
import {RenderPart} from '../../internal/components/RenderPart'
import {forwardRenderPart, getRenderElementProps, resolveRenderProp} from '../../internal/utils/renderPart'
import type {PolymorphicRenderProps} from '../../internal/utils/renderPart'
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

export const BannerRoot = forwardRenderPart<'section', RootOwnProps, BannerRenderProps, BannerState>(
  function BannerRoot(
    {
      as: Component = 'section',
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
      className,
      ...props
    },
    forwardedRef,
  ) {
    'use memo'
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
      const title = root?.querySelector('[data-banner-title]')
      if (!title && !hasCustomName && !label && !labelledBy) {
        throw new Error(
          'Expected a title to be provided to the <Banner> component with the `title` prop or through `<Banner.Title>` but no title was found',
        )
      }
      const labelledByIds = renderedLabelledBy?.split(/\s+/) ?? []
      warning(
        title?.id && title.id !== titleId && !renderedLabel && !labelledByIds.includes(title.id),
        'The id "%s" on <Banner.Title> is not referenced by the banner. Pass the same id to `aria-labelledby` on <Banner.Root> so the banner is named by its title.',
        title?.id,
      )
    }, [label, labelledBy, titleId])

    return (
      <BannerContext.Provider value={{titleId, state, onDismiss}}>
        <RenderPart
          aria-labelledby={labelledBy ?? (label ? undefined : titleId)}
          aria-label={labelledBy ? undefined : label}
          tabIndex={-1}
          data-variant={variant}
          data-layout={layout}
          data-actions-layout={actionsLayout}
          data-flush={flush ? '' : undefined}
          data-dismissible={onDismiss ? '' : undefined}
          data-title-hidden={hideTitle ? '' : undefined}
          data-has-actions={hasActions ? '' : undefined}
          {...props}
          ref={ref}
          className={clsx(classes.Banner, className)}
          partOptions={{
            name: 'Banner.Root',
            as: Component,
            render,
            state,
          }}
        />
      </BannerContext.Provider>
    )
  },
)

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

// The configured Banner keeps custom visuals exposed to assistive technology, so its props win over the
// decorative default. The public part is always decorative.
export const BannerVisualImpl = React.forwardRef<HTMLDivElement, BannerVisualProps>(function BannerVisual(
  {as: Component = 'div', render, className, children, ...props},
  ref,
) {
  const {state} = useBannerContext()
  return (
    <RenderPart
      aria-hidden="true"
      {...props}
      ref={ref}
      className={clsx(classes.BannerIcon, className)}
      partOptions={{
        name: 'Banner.Visual',
        as: Component,
        render,
        state,
      }}
    >
      {children === undefined ? iconForVariant[state.variant] : children}
    </RenderPart>
  )
})

export const BannerVisual = forwardRenderPart<'div', object, BannerRenderProps, BannerState>(
  function BannerVisual(props, ref) {
    'use memo'
    return <BannerVisualImpl {...props} ref={ref} aria-hidden="true" />
  },
)

export const BannerContainer = forwardRenderPart<'div', object, BannerRenderProps, BannerState>(
  function BannerContainer({as: Component = 'div', render, className, ...props}, ref) {
    'use memo'
    const {state} = useBannerContext()
    return (
      <RenderPart
        {...props}
        ref={ref}
        className={clsx(classes.BannerContainer, className)}
        partOptions={{
          name: 'Banner.Container',
          as: Component,
          render,
          state,
        }}
      />
    )
  },
)

export const BannerContent = forwardRenderPart<'div', object, BannerRenderProps, BannerState>(function BannerContent(
  {as: Component = 'div', render, className, ...props},
  ref,
) {
  'use memo'
  const {state} = useBannerContext()
  return (
    <RenderPart
      {...props}
      ref={ref}
      className={clsx(classes.BannerContent, className)}
      partOptions={{
        name: 'Banner.Content',
        as: Component,
        render,
        state,
      }}
    />
  )
})

export type BannerCloseRenderProps = BannerRenderProps & React.ButtonHTMLAttributes<HTMLElement>

// Match IconButton: the label tooltip also names the control, so skip it when the target names or disables itself.
function getCloseTooltipText(
  nameProps: {'aria-label'?: string; 'aria-labelledby'?: string},
  disabled: boolean | undefined,
  render: unknown,
) {
  const resolved = resolveRenderProp(render)
  // Only native render elements expose the trigger's final props here.
  // eslint-disable-next-line primer-local/element-type-check
  if (!React.isValidElement(resolved) || typeof resolved.type !== 'string') return undefined

  const elementProps = getRenderElementProps(resolved) as Record<string, unknown> | undefined
  if (
    disabled ||
    elementProps?.disabled ||
    elementProps?.['aria-label'] !== undefined ||
    elementProps?.['aria-labelledby'] !== undefined
  ) {
    return undefined
  }
  return nameProps['aria-label'] || undefined
}

export type BannerCloseProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  object,
  BannerCloseRenderProps,
  BannerState,
  As
>

export const BannerClose = forwardRenderPart<'button', object, BannerCloseRenderProps, BannerState>(
  function BannerClose(
    {
      as: Component = 'button',
      render,
      className,
      children,
      onClick,
      'aria-label': label,
      'aria-labelledby': labelledBy,
      ...props
    },
    ref,
  ) {
    'use memo'
    const {state, onDismiss} = useBannerContext()
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      onDismiss?.()
      onClick?.(event)
    }
    const nameProps = labelledBy ? {'aria-labelledby': labelledBy} : {'aria-label': label ?? 'Dismiss banner'}
    const {tooltipId} = React.useContext(TooltipContext)
    const {tooltipId: tooltipIdV1} = React.useContext(TooltipContextV1)

    if (render !== undefined) {
      const tooltipText = tooltipId || tooltipIdV1 ? undefined : getCloseTooltipText(nameProps, props.disabled, render)
      const closePart = (
        <RenderPart
          type="button"
          {...(tooltipText ? {} : nameProps)}
          {...props}
          ref={tooltipText ? undefined : ref}
          className={clsx(classes.BannerDismiss, className)}
          onClick={handleClick}
          data-component="Banner.Close"
          partOptions={{
            name: 'Banner.Close',
            as: Component,
            render,
            state,
          }}
        >
          {children === undefined ? <XIcon /> : children}
        </RenderPart>
      )
      return tooltipText ? (
        <Tooltip ref={ref} text={tooltipText} type="label">
          {closePart}
        </Tooltip>
      ) : (
        closePart
      )
    }

    return (
      // eslint-disable-next-line primer-react/a11y-remove-disable-tooltip -- Custom triggers own their accessible name and tooltip.
      <IconButton
        data-component="Banner.Close"
        {...nameProps}
        {...props}
        ref={ref}
        as={Component}
        className={clsx(classes.BannerDismiss, className)}
        onClick={handleClick}
        icon={XIcon}
        variant="invisible"
        unsafeDisableTooltip={typeof Component !== 'string'}
      >
        {children}
      </IconButton>
    )
  },
)
