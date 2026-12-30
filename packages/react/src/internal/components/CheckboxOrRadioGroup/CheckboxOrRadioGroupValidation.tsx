import React from 'react'
import InputValidation from '../InputValidation'
import type {FormValidationStatus} from '../../../utils/types/FormValidationStatus'
import CheckboxOrRadioGroupContext from './CheckboxOrRadioGroupContext'
import type {WithSlotMarker} from '../../../utils/types'

export type CheckboxOrRadioGroupValidationProps = {
  /** Changes the visual style to match the validation status */
  variant: FormValidationStatus
}

const CheckboxOrRadioGroupValidation = React.forwardRef<
  HTMLSpanElement,
  React.PropsWithChildren<CheckboxOrRadioGroupValidationProps>
>(function CheckboxOrRadioGroupValidation({children, variant}, ref) {
  const {validationMessageId = '', parentName} = React.useContext(CheckboxOrRadioGroupContext)
  return (
    <InputValidation
      ref={ref}
      validationStatus={variant}
      id={validationMessageId}
      data-component={parentName ? `${parentName}.Validation` : undefined}
    >
      {children}
    </InputValidation>
  )
}) as WithSlotMarker<
  React.ForwardRefExoticComponent<
    React.PropsWithChildren<CheckboxOrRadioGroupValidationProps> & React.RefAttributes<HTMLSpanElement>
  >
>

export default CheckboxOrRadioGroupValidation

CheckboxOrRadioGroupValidation.__SLOT__ = Symbol('CheckboxOrRadioGroup.Validation')
