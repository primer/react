import React, {forwardRef, type JSX} from 'react'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import type {ButtonProps, NotificationIndicatorPlacement} from './types'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {VisuallyHidden} from '../VisuallyHidden'
import Spinner from '../Spinner'
import CounterLabel from '../CounterLabel'
import {useId} from '../hooks'
import {ConditionalWrapper} from '../internal/components/ConditionalWrapper'
import {mergeIdRefs, resolveLabelledBy} from '../internal/utils/idRefs'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'
import {AriaStatus} from '../live-region'
import {clsx} from 'clsx'
import classes from './ButtonBase.module.css'
import {isElement, isValidElementType} from 'react-is'
import {useFeatureFlag} from '../FeatureFlags'

const BUTTON_LOADING_DISABLED_STYLES_FEATURE_FLAG = 'primer_react_button_loading_disabled_styles'

const renderModuleVisual = (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Visual: React.ElementType | React.ReactElement<any>,
  loading: boolean,
  visualName: string,
  counterLabel: boolean,
) => (
  <span
    data-component={visualName}
    className={clsx(
      !counterLabel && classes.Visual,
      visualName === 'leadingVisual' && classes.LeadingVisual,
      loading ? classes.LoadingSpinner : classes.VisualWrap,
    )}
  >
    {loading ? <Spinner size="small" /> : isElement(Visual) ? Visual : <Visual />}
  </span>
)

const renderIcon = (icon: ButtonProps['icon']): React.ReactNode =>
  isValidElementType(icon) && typeof icon !== 'string' ? React.createElement(icon) : (icon as React.ReactNode)

type ButtonBaseComponentProps = Omit<ButtonProps, 'notificationIndicator'> & {
  notificationIndicator?: NotificationIndicatorPlacement
}

const ButtonBase = forwardRef(({children, as: Component = 'button', ...props}, forwardedRef): JSX.Element => {
  const {
    leadingVisual: LeadingVisual,
    trailingVisual: TrailingVisual,
    trailingAction: TrailingAction,
    ['aria-describedby']: ariaDescribedBy,
    ['aria-labelledby']: ariaLabelledBy,
    count,
    icon: Icon,
    id,
    variant = 'default',
    size = 'medium',
    alignContent = 'center',
    block = false,
    loading,
    loadingAnnouncement = 'Loading',
    inactive,
    onClick,
    labelWrap,
    notificationIndicator,
    className,
    ...rest
  } = props

  const innerRef = React.useRef<HTMLButtonElement>(null)
  const mergedRef = useMergedRefs(forwardedRef, innerRef)
  const loadingDisabledStylesEnabled = useFeatureFlag(BUTTON_LOADING_DISABLED_STYLES_FEATURE_FLAG)
  const consistentIdReferences = useConsistentIdReferences()

  const uuid = useId(id)
  const loadingAnnouncementID = `${uuid}-loading-announcement`

  // While loading, the visible label names the button. Consumer labelling replaces it, and icon-only buttons have no
  // visible label to reference.
  const loadingLabelId = loading && children ? `${uuid}-label` : undefined

  if (__DEV__) {
    if (notificationIndicator === 'leadingVisual' && !LeadingVisual) {
      // eslint-disable-next-line no-console
      console.warn('Button: `notificationIndicator="leadingVisual"` requires a `leadingVisual` prop.')
    }

    // Validate that the element is a semantic button/anchor.
    // This runs during render (not in an effect) to avoid a conditional hook call
    // that prevents React Compiler from optimizing this component.
    const el = innerRef.current
    if (
      el &&
      !(el instanceof HTMLButtonElement) &&
      !((el as unknown) instanceof HTMLAnchorElement) &&
      !((el as HTMLElement).tagName === 'SUMMARY')
    ) {
      // eslint-disable-next-line no-console
      console.warn('This component should be an instanceof a semantic button or anchor')
    }
  }
  return (
    <ConditionalWrapper
      // If anything is passed to `loading`, we need the wrapper:
      // If we just checked for `loading` as a boolean, the wrapper wouldn't be rendered
      // when `loading` is `false`.
      // Then, the component re-renders in a way that the button will lose focus when switching between loading states.
      if={typeof loading !== 'undefined'}
      className={block ? classes.ConditionalWrapper : variant === 'link' ? classes.ConditionalWrapperLink : undefined}
      data-loading-wrapper
    >
      <Component
        aria-disabled={loading ? true : undefined}
        data-component="Button"
        {...rest}
        // @ts-ignore temporary disable as we migrate to css modules, until we remove PolymorphicForwardRefComponent
        ref={mergedRef}
        className={clsx(classes.ButtonBase, className)}
        data-block={block ? 'block' : null}
        data-inactive={inactive ? true : undefined}
        data-loading={Boolean(loading)}
        data-loading-disabled-styles={loadingDisabledStylesEnabled ? true : undefined}
        data-no-visuals={!LeadingVisual && !TrailingVisual && !TrailingAction ? true : undefined}
        data-size={size}
        data-variant={variant}
        data-label-wrap={labelWrap}
        data-notification-indicator={notificationIndicator}
        data-has-count={count !== undefined ? true : undefined}
        data-icon-only-counter={count !== undefined && LeadingVisual && !children ? true : undefined}
        aria-describedby={
          consistentIdReferences
            ? mergeIdRefs(ariaDescribedBy, loading && loadingAnnouncementID)
            : // primer_react_consistent_id_references off: the loading announcement goes first
              mergeIdRefs(loading && loadingAnnouncementID, ariaDescribedBy)
        }
        aria-labelledby={
          consistentIdReferences
            ? resolveLabelledBy({'aria-label': rest['aria-label'], 'aria-labelledby': ariaLabelledBy}, loadingLabelId)
            : // primer_react_consistent_id_references off: the loading label is added to consumer labelling
              mergeIdRefs(loadingLabelId, ariaLabelledBy)
        }
        id={id}
        // @ts-ignore temporary disable as we migrate to css modules, until we remove PolymorphicForwardRefComponent
        onClick={loading ? undefined : onClick}
      >
        {Icon !== undefined && Icon !== null ? (
          loading ? (
            <Spinner size="small" />
          ) : (
            renderIcon(Icon)
          )
        ) : (
          <>
            <span data-component="buttonContent" data-align={alignContent} className={classes.ButtonContent}>
              {
                /* If there are no leading/trailing visuals/actions to replace with a loading spinner,
                     render a loading spiner in place of the button content. */
                loading &&
                  !LeadingVisual &&
                  !TrailingVisual &&
                  !TrailingAction &&
                  count === undefined &&
                  renderModuleVisual(Spinner, loading, 'loadingSpinner', false)
              }
              {
                /* Render a leading visual unless the button is in a loading state.
                     Then replace the leading visual with a loading spinner. */
                LeadingVisual && renderModuleVisual(LeadingVisual, Boolean(loading), 'leadingVisual', false)
              }
              {children && (
                <span data-component="text" className={classes.Label} id={loadingLabelId}>
                  {children}
                </span>
              )}
              {
                /* If there is a count, render a counter label unless there is a trailing visual.
                     Then render the counter label as a trailing visual.
                     Replace the counter label or the trailing visual with a loading spinner if:
                     - the button is in a loading state
                     - there is no leading visual to replace with a loading spinner
                  */
                count !== undefined && !TrailingVisual
                  ? renderModuleVisual(
                      <CounterLabel className={classes.CounterLabel} data-component="ButtonCounter">
                        {count}
                      </CounterLabel>,
                      Boolean(loading) && !LeadingVisual,
                      'trailingVisual',
                      true,
                    )
                  : TrailingVisual
                    ? renderModuleVisual(TrailingVisual, Boolean(loading) && !LeadingVisual, 'trailingVisual', false)
                    : null
              }
            </span>
            {
              /* If there is a trailing action, render it unless the button is in a loading state
                   and there is no leading or trailing visual to replace with a loading spinner. */
              TrailingAction &&
                renderModuleVisual(
                  TrailingAction,
                  Boolean(loading) && !LeadingVisual && !TrailingVisual,
                  'trailingAction',
                  false,
                )
            }
          </>
        )}
      </Component>
      {loading && (
        <VisuallyHidden>
          <AriaStatus id={loadingAnnouncementID}>{loadingAnnouncement}</AriaStatus>
        </VisuallyHidden>
      )}
    </ConditionalWrapper>
  )
}) as PolymorphicForwardRefComponent<'button' | 'a', ButtonBaseComponentProps>

export {ButtonBase}
