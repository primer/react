import React from 'react'
import VisuallyHidden from '../../../_VisuallyHidden'
import CheckboxOrRadioGroupContext from './CheckboxOrRadioGroupContext'
import classes from './CheckboxOrRadioGroup.module.css'
import {Stack} from '../../../Stack'
import {clsx} from 'clsx'
import type {FCWithSlotMarker} from '../../../utils/types'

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

const CheckboxOrRadioGroupLabel: FCWithSlotMarker<React.PropsWithChildren<CheckboxOrRadioGroupLabelProps>> = ({
  children,
  className,
  visuallyHidden = false,
}) => {
  const {required, disabled, parentName} = React.useContext(CheckboxOrRadioGroupContext)

  return (
    <VisuallyHidden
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
}

export default CheckboxOrRadioGroupLabel

CheckboxOrRadioGroupLabel.__SLOT__ = Symbol('CheckboxOrRadioGroup.Label')
