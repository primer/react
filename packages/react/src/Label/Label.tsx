import {clsx} from 'clsx'
import classes from './Label.module.css'
import React from 'react'
import {isValidElementType} from 'react-is'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

export type LabelProps = {
  /**
   * The color of the label
   *
   * @default 'default'
   */
  variant?: LabelColorOptions
  /**
   * How large the label is rendered
   *
   * @default 'small'
   */
  size?: LabelSizeKeys
  /**
   * An element or icon to render after the label's content, such as a dropdown caret
   */
  trailingAction?: React.ElementType | React.ReactNode
}

export type LabelColorOptions =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'success'
  | 'attention'
  | 'severe'
  | 'danger'
  | 'done'
  | 'sponsors'

type LabelSizeKeys = 'small' | 'large'

const Label = React.forwardRef(function Label(
  {
    as: Component = 'span',
    size = 'small',
    variant = 'default',
    className,
    trailingAction: TrailingAction,
    children,
    ...rest
  },
  ref,
) {
  const isButton = (Component as unknown as string) === 'button'
  return (
    <Component
      className={clsx(className, classes.Label)}
      data-size={size}
      data-variant={variant}
      ref={ref}
      {...(isButton ? {type: 'button', ...rest} : rest)}
      data-component="Label"
    >
      {children}
      {TrailingAction !== undefined && TrailingAction !== null && TrailingAction !== false && (
        <span data-component="trailingAction">
          {typeof TrailingAction !== 'string' && isValidElementType(TrailingAction) ? (
            <TrailingAction />
          ) : (
            TrailingAction
          )}
        </span>
      )}
    </Component>
  )
}) as PolymorphicForwardRefComponent<'span', LabelProps>

export default Label
