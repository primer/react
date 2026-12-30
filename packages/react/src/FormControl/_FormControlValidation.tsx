import React from 'react'
import InputValidation from '../internal/components/InputValidation'
import type {FormValidationStatus} from '../utils/types/FormValidationStatus'
import {useFormControlContext} from './_FormControlContext'
import type {WithSlotMarker} from '../utils/types'

export type FormControlValidationProps = {
  /**
   * Changes the visual style to match the validation status
   */
  variant: FormValidationStatus
  /**
   * May be used to override the ID assigned by FormControl's React Context
   */
  id?: string
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * Inline styles applied to the validation message element.
   */
  style?: React.CSSProperties
}

const FormControlValidation = React.forwardRef<HTMLSpanElement, React.PropsWithChildren<FormControlValidationProps>>(
  function FormControlValidation({children, className, variant, id, style}, ref) {
    const {validationMessageId} = useFormControlContext()
    return (
      <InputValidation
        ref={ref}
        className={className}
        validationStatus={variant}
        id={id || validationMessageId || ''}
        style={style}
        data-component="FormControl.Validation"
      >
        {children}
      </InputValidation>
    )
  },
) as WithSlotMarker<
  React.ForwardRefExoticComponent<
    React.PropsWithChildren<FormControlValidationProps> & React.RefAttributes<HTMLSpanElement>
  >
>

FormControlValidation.__SLOT__ = Symbol('FormControl.Validation')

export default FormControlValidation
