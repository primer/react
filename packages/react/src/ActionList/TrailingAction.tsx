import type React from 'react'
import {forwardRef} from 'react'
import {Button, IconButton} from '../Button'
import type {IconButtonProps} from '../Button/types'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import {clsx} from 'clsx'
import classes from './ActionList.module.css'

type ElementProps =
  | {
      /**
       * HTML element to render as.
       *
       * @default 'button'
       */
      as?: 'button'
      /**
       * URL for the action when it is rendered as a link with `as="a"`.
       */
      href?: never
      /**
       * Whether the action is in a loading state, which shows a spinner in place of the icon.
       * Only available when `as` is `'button'`.
       *
       * @default false
       */
      loading?: boolean
    }
  | {
      /**
       * HTML element to render as.
       *
       * @default 'button'
       */
      as: 'a'
      /**
       * URL for the action when it is rendered as a link with `as="a"`.
       */
      href: string
      /**
       * Whether the action is in a loading state, which shows a spinner in place of the icon.
       * Only available when `as` is `'button'`.
       *
       * @default false
       */
      loading?: never
    }

export type ActionListTrailingActionProps = ElementProps & {
  /**
   * Octicon to render in an `IconButton`. When this is not set, the action renders as a `Button` with `label` as its text.
   */
  icon?: React.ElementType
  /**
   * Accessible name for the action. It is also the visible text when `icon` is not set.
   */
  label: string
  /**
   * Class name applied to the element that wraps the action.
   */
  className?: string
  /**
   * Inline styles applied to the element that wraps the action.
   */
  style?: React.CSSProperties
} & Pick<IconButtonProps, 'tooltipDirection'>

export const TrailingAction = forwardRef(
  (
    {as = 'button', icon, label, href = null, className, style, loading, tooltipDirection = 'w', ...props},
    forwardedRef,
  ) => {
    return (
      <span
        className={clsx(className, classes.TrailingAction)}
        data-component="ActionList.TrailingAction"
        style={style}
      >
        {icon ? (
          <IconButton
            as={as}
            aria-label={label}
            icon={icon}
            variant="invisible"
            tooltipDirection={tooltipDirection}
            // @ts-expect-error StyledButton wants both Anchor and Button props
            href={href}
            loading={loading}
            data-loading={Boolean(loading)}
            ref={forwardedRef}
            className={classes.TrailingActionButton}
            {...props}
          />
        ) : (
          <Button
            variant="invisible"
            // @ts-expect-error StyledButton wants both Anchor and Button props
            as={as}
            href={href}
            loading={loading}
            data-loading={Boolean(loading)}
            data-has-label="true"
            ref={forwardedRef}
            className={classes.TrailingActionButton}
            {...props}
          >
            {label}
          </Button>
        )}
      </span>
    )
  },
) as PolymorphicForwardRefComponent<'button' | 'a', ActionListTrailingActionProps>

TrailingAction.__SLOT__ = Symbol('ActionList.TrailingAction')
