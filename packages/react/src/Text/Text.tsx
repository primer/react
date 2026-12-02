import {clsx} from 'clsx'
import type React from 'react'
import {type ForwardedRef} from 'react'
import classes from './Text.module.css'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'

export type TextProps<As extends React.ElementType = 'span'> = PolymorphicProps<
  As,
  'span',
  {
    /** Sets the font size of the text. */
    size?: 'large' | 'medium' | 'small'
    /** Sets the font weight of the text. */
    weight?: 'light' | 'normal' | 'medium' | 'semibold'
    /** Sets the CSS `white-space` property of the text. */
    whiteSpace?: 'pre' | 'normal' | 'nowrap' | 'pre-wrap' | 'pre-line'
    /** Class name(s) for custom styling. */
    className?: string
  }
>

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function Text<As extends React.ElementType>(props: TextProps<As>, ref: ForwardedRef<any>) {
  const {as: Component = 'span', className, size, weight, whiteSpace, ...rest} = props

  return (
    <Component
      className={clsx(className, classes.Text)}
      data-component="Text"
      data-size={size}
      data-weight={weight}
      data-white-space={whiteSpace}
      {...rest}
      ref={ref}
    />
  )
}

Text.displayName = 'Text'

export default fixedForwardRef(Text)
