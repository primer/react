import {clsx} from 'clsx'
import React from 'react'
import classes from './InputLabel.module.css'

type BaseProps = {
  disabled?: boolean
  required?: boolean
  requiredText?: string
  requiredIndicator?: boolean
  visuallyHidden?: boolean
  id?: string
  className?: string
}

export type LabelProps = BaseProps & {
  htmlFor?: string
  /**
   * The label element can be changed to a 'legend' when it's being used to label a fieldset, or a 'span' when it's being used to label an element that is not a form input. For example: when using a FormControl to render a labeled SegmentedControl, the label should be a 'span'.
   *
   * @default 'label'
   */
  as?: 'label'
}

export type LegendOrSpanProps = BaseProps & {
  /**
   * The label element can be changed to a 'legend' when it's being used to label a fieldset, or a 'span' when it's being used to label an element that is not a form input. For example: when using a FormControl to render a labeled SegmentedControl, the label should be a 'span'.
   *
   * @default 'label'
   */
  as: 'legend' | 'span'
  htmlFor?: undefined
}

type Props = React.PropsWithChildren<LabelProps | LegendOrSpanProps>

const InputLabel = React.forwardRef<HTMLElement, Props>(function InputLabel(
  {
    children,
    disabled,
    htmlFor,
    id,
    required,
    requiredText,
    requiredIndicator,
    visuallyHidden,
    as = 'label',
    className,
    ...props
  },
  ref,
) {
  const Component = as

  return (
    <Component
      ref={ref as React.Ref<HTMLLabelElement & HTMLLegendElement & HTMLSpanElement>}
      data-control-disabled={disabled ? '' : undefined}
      data-visually-hidden={visuallyHidden ? '' : undefined}
      htmlFor={htmlFor}
      id={id}
      className={clsx(className, classes.Label)}
      {...props}
    >
      {required || requiredText ? (
        <span className={classes.RequiredText}>
          <span>{children}</span>
          <span aria-hidden={requiredIndicator ? undefined : true}>{requiredText ?? '*'}</span>
        </span>
      ) : (
        children
      )}
    </Component>
  )
})

export {InputLabel}
