import {clsx} from 'clsx'
import React from 'react'
import Text from '../Text'
import classes from './FormControlCaption.module.css'
import {useFormControlContext} from './_FormControlContext'
import type {WithSlotMarker} from '../utils/types'

export type FormControlCaptionProps = React.PropsWithChildren<{
  /**
   * Custom ID to override the ID set by FormControl's React Context
   */
  id?: string
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * Inline styles applied to the caption element.
   */
  style?: React.CSSProperties
}>

const FormControlCaption = React.forwardRef<HTMLSpanElement, FormControlCaptionProps>(function FormControlCaption(
  {id, children, className, style},
  ref,
) {
  const {captionId, disabled} = useFormControlContext()

  return (
    <Text
      ref={ref}
      id={id ?? captionId}
      className={clsx(className, classes.Caption)}
      data-control-disabled={disabled ? '' : undefined}
      style={style}
      data-component="FormControl.Caption"
    >
      {children}
    </Text>
  )
}) as WithSlotMarker<React.ForwardRefExoticComponent<FormControlCaptionProps & React.RefAttributes<HTMLSpanElement>>>

FormControlCaption.__SLOT__ = Symbol('FormControl.Caption')

export {FormControlCaption}
