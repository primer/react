import {clsx} from 'clsx'
import type React from 'react'
import Text from '../Text'
import classes from './FormControlCaption.module.css'
import {useFormControlContext} from './_FormControlContext'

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

function FormControlCaption({id, children, className, style}: FormControlCaptionProps) {
  const {captionId, disabled} = useFormControlContext()

  return (
    <Text
      id={id ?? captionId}
      className={clsx(className, classes.Caption)}
      data-control-disabled={disabled ? '' : undefined}
      style={style}
      data-component="FormControl.Caption"
    >
      {children}
    </Text>
  )
}

FormControlCaption.__SLOT__ = Symbol('FormControl.Caption')

export {FormControlCaption}
