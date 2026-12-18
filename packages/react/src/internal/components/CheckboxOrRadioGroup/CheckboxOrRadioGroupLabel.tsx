import React from 'react'
import VisuallyHidden from '../../../_VisuallyHidden'
import CheckboxOrRadioGroupContext from './CheckboxOrRadioGroupContext'
import classes from './CheckboxOrRadioGroup.module.css'
import {Stack} from '../../../Stack'
import {clsx} from 'clsx'
import type {WithSlotMarker} from '../../../utils/types'

export type CheckboxOrRadioGroupLabelProps = {
  /** Class name for custom styling */
  className?: string
  /**
   * Whether to visually hide the fieldset legend
   *
   * @default false
   */
  visuallyHidden?: boolean
}

const CheckboxOrRadioGroupLabel = React.forwardRef<
  HTMLSpanElement,
  React.PropsWithChildren<CheckboxOrRadioGroupLabelProps>
>(function CheckboxOrRadioGroupLabel({children, className, visuallyHidden = false}, ref) {
  const {required, disabled, parentName} = React.useContext(CheckboxOrRadioGroupContext)

  return (
    <VisuallyHidden
      ref={ref}
      className={clsx(className, classes.RadioGroupLabel)}
      isVisible={!visuallyHidden}
      title={required ? 'required field' : undefined}
      data-label-disabled={disabled ? '' : undefined}
      data-component={parentName ? `${parentName}.Label` : undefined}
    >
      {required ? (
        <Stack direction="horizontal" gap="none">
          <div className={classes.GroupLabelChildren}>{children}</div>
          <span>*</span>
        </Stack>
      ) : (
        children
      )}
    </VisuallyHidden>
  )
}) as WithSlotMarker<
  React.ForwardRefExoticComponent<
    React.PropsWithChildren<CheckboxOrRadioGroupLabelProps> & React.RefAttributes<HTMLSpanElement>
  >
>

export default CheckboxOrRadioGroupLabel

CheckboxOrRadioGroupLabel.__SLOT__ = Symbol('CheckboxOrRadioGroup.Label')
