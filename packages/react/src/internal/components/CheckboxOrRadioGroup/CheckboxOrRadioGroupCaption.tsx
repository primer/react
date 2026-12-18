import React from 'react'
import Text from '../../../Text'
import CheckboxOrRadioGroupContext from './CheckboxOrRadioGroupContext'
import classes from './CheckboxOrRadioGroup.module.css'
import {clsx} from 'clsx'
import type {WithSlotMarker} from '../../../utils/types'

type CheckboxOrRadioGroupCaptionProps = React.PropsWithChildren<{
  /** Class name for custom styling */
  className?: string
}>

const CheckboxOrRadioGroupCaption = React.forwardRef<HTMLSpanElement, CheckboxOrRadioGroupCaptionProps>(
  function CheckboxOrRadioGroupCaption({className, children}, ref) {
    const {captionId, parentName} = React.useContext(CheckboxOrRadioGroupContext)
    return (
      <Text
        ref={ref}
        className={clsx(className, classes.CheckboxOrRadioGroupCaption)}
        id={captionId}
        data-component={parentName ? `${parentName}.Caption` : undefined}
      >
        {children}
      </Text>
    )
  },
) as WithSlotMarker<
  React.ForwardRefExoticComponent<CheckboxOrRadioGroupCaptionProps & React.RefAttributes<HTMLSpanElement>>
>

export default CheckboxOrRadioGroupCaption

CheckboxOrRadioGroupCaption.__SLOT__ = Symbol('CheckboxOrRadioGroup.Caption')
