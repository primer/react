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

type InternalLabelProps = LabelProps &
  React.HTMLAttributes<HTMLSpanElement | HTMLButtonElement> & {
    as?: 'span' | 'button'
  }

const Label = React.forwardRef<HTMLSpanElement | HTMLButtonElement, InternalLabelProps>(function Label(
  {as: Component = 'span', size = 'small', variant = 'default', className, ...rest},
  ref,
) {
  return (
    <Component
      className={clsx(className, classes.Label)}
      data-size={size}
      data-variant={variant}
      // TypeScript cannot resolve polymorphic ref types at compile time.
      // This assertion is safe because the ref will match the actual rendered element.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      {...(Component === 'button'
        ? // Default to `type="button"` so a `<button>` label doesn't submit an enclosing form; `rest.type` can still override it.
          ({type: 'button', ...rest} as React.ButtonHTMLAttributes<HTMLButtonElement>)
        : (rest as React.HTMLAttributes<HTMLSpanElement>))}
      data-component="Label"
    />
  )
}) as PolymorphicForwardRefComponent<'span', LabelProps>

export default Label
