import React from 'react'
import {useFormControlContext} from './_FormControlContext'
import classes from './FormControlLeadingVisual.module.css'
import type {WithSlotMarker} from '../utils/types'

type FormControlLeadingVisualProps = React.PropsWithChildren<{
  /**
   * Inline styles applied to the leading visual container.
   */
  style?: React.CSSProperties
}>

const FormControlLeadingVisual = React.forwardRef<HTMLDivElement, FormControlLeadingVisualProps>(
  function FormControlLeadingVisual({children, style}, ref) {
    const {disabled, captionId} = useFormControlContext()
    return (
      <div
        ref={ref}
        className={classes.LeadingVisual}
        data-control-disabled={disabled ? '' : undefined}
        style={style}
        data-has-caption={captionId ? '' : undefined}
        data-component="FormControl.LeadingVisual"
      >
        {children}
      </div>
    )
  },
) as WithSlotMarker<
  React.ForwardRefExoticComponent<FormControlLeadingVisualProps & React.RefAttributes<HTMLDivElement>>
>

FormControlLeadingVisual.__SLOT__ = Symbol('FormControl.LeadingVisual')

export default FormControlLeadingVisual
