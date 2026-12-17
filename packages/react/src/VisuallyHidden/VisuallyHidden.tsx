import {clsx} from 'clsx'
import type React from 'react'
import {forwardRef, type HTMLAttributes} from 'react'
import classes from './VisuallyHidden.module.css'

/**
 * Provides a component that implements the "visually hidden" technique. This is
 * analogous to the common `sr-only` class. Children that are rendered inside
 * this component will not be visible but will be available to screen readers.
 *
 * Note: if this component, or a descendant, has focus then this component will
 * no longer be visually hidden.
 *
 * @see https://www.scottohara.me/blog/2023/03/21/visually-hidden-hack.html
 */
export const VisuallyHidden = forwardRef<HTMLSpanElement, VisuallyHiddenProps>(function VisuallyHidden(
  {className, children, ...rest},
  ref,
) {
  return (
    <span ref={ref} className={clsx(className, classes.VisuallyHidden)} {...rest}>
      {children}
    </span>
  )
})

export type VisuallyHiddenProps = React.PropsWithChildren<
  HTMLAttributes<HTMLSpanElement> & {
    className?: string
  }
>
