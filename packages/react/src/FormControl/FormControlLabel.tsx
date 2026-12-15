import React from 'react'
import {useFormControlContext} from './_FormControlContext'
import {InputLabel} from '../internal/components/InputLabel'
import type {WithSlotMarker} from '../utils/types'

export type Props = {
  /**
   * Whether the label should be visually hidden
   *
   * @default false
   */
  visuallyHidden?: boolean
  /**
   * The text to display when the field is required
   *
   * @default '*'
   */
  requiredText?: string
  /**
   * Whether to show or hide the required text in the accessibility tree, the required text is still shown visually.
   *
   * @default true
   */
  requiredIndicator?: boolean
  /**
   * The `id` of the label element. Defaults to an ID derived from FormControl's `id`.
   */
  id?: string
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * Inline styles applied to the label element.
   */
  style?: React.CSSProperties
}

type FormControlLabelProps = React.PropsWithChildren<
  {
    /**
     * Overrides the `htmlFor` set from FormControl's React Context.
     * The unique identifier for the associated input.
     */
    htmlFor?: string
  } & React.ComponentPropsWithoutRef<typeof InputLabel> &
    Props
>

const FormControlLabel = React.forwardRef<HTMLElement, FormControlLabelProps>(function FormControlLabel(
  {as, children, htmlFor, id, visuallyHidden, requiredIndicator = true, requiredText, className, ...props},
  ref,
) {
  const {disabled, id: formControlId, required, isReferenced, labelId} = useFormControlContext()
  const resolvedId = id ?? labelId

  /**
   * Ensure we can pass through props correctly, since legend/span accept no defined 'htmlFor'
   */
  const labelProps: React.ComponentPropsWithoutRef<typeof InputLabel> =
    as === 'legend' || as === 'span'
      ? {
          as,
          id: resolvedId,
          className,
          visuallyHidden,
          required,
          requiredText,
          requiredIndicator,
          disabled,
          ...props,
        }
      : {
          as,
          id: resolvedId,
          className,
          visuallyHidden,
          htmlFor: isReferenced === false ? undefined : htmlFor || formControlId,
          required,
          requiredText,
          requiredIndicator,
          disabled,
          ...props,
        }

  return (
    <InputLabel {...labelProps} ref={ref} data-component="FormControl.Label">
      {children}
    </InputLabel>
  )
}) as WithSlotMarker<React.ForwardRefExoticComponent<FormControlLabelProps & React.RefAttributes<HTMLElement>>>

FormControlLabel.__SLOT__ = Symbol('FormControl.Label')

export default FormControlLabel
