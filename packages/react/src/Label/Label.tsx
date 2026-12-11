import {clsx} from 'clsx'
import classes from './Label.module.css'
import React from 'react'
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
  {as: Component = 'span', size = 'small', variant = 'default', className, ...rest},
  ref,
) {
  // Default to `type="button"` so a `<button>` label doesn't submit an enclosing form.
  // `Component` is only ever 'span' or 'button' at runtime; the cast below is purely to
  // perform this internal comparison without altering the component's public prop types.
  const isButton = (Component as unknown as string) === 'button'
  return (
    <Component
      className={clsx(className, classes.Label)}
      data-size={size}
      data-variant={variant}
      ref={ref}
      {...(isButton ? {type: 'button', ...rest} : rest)}
      data-component="Label"
    />
  )
}) as PolymorphicForwardRefComponent<'span', LabelProps>

export default Label
