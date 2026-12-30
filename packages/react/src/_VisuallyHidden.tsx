import classes from './_VisuallyHidden.module.css'
import {clsx} from 'clsx'
import {fixedForwardRef, type PolymorphicProps} from './utils/modern-polymorphic'
import type {ElementType, ForwardedRef} from 'react'

type VisuallyHiddenProps<As extends ElementType = 'span'> = PolymorphicProps<
  As,
  'span',
  {
    isVisible?: boolean
  }
>

function VisuallyHidden<As extends ElementType = 'span'>(
  {isVisible, children, as, className, ...rest}: VisuallyHiddenProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref: ForwardedRef<any>,
) {
  const Component = as || 'span'
  return (
    <Component className={clsx(className, {[classes.InternalVisuallyHidden]: !isVisible})} {...rest} ref={ref}>
      {children}
    </Component>
  )
}

export default fixedForwardRef(VisuallyHidden)
