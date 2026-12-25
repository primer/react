import {clsx} from 'clsx'
import type {HTMLAttributes} from 'react'
import type React from 'react'
import {forwardRef} from 'react'
import {VisuallyHidden} from '../VisuallyHidden'
import classes from './CounterLabel.module.css'

export type CounterLabelProps = React.PropsWithChildren<
  HTMLAttributes<HTMLSpanElement> & {
    /**
     * Use `variant` instead.
     *
     * @deprecated use variant instead
     */
    scheme?: 'primary' | 'secondary'
    /** Pass in 'primary' for a darker background and inverse text, or 'secondary' for a lighter background and primary text. Omitting the variant prop renders the default counter scheme */
    variant?: 'primary' | 'secondary'
    /** Class name(s) for custom styling. */
    className?: string
    'data-component'?: string
  }
>

const CounterLabel = forwardRef<HTMLSpanElement, CounterLabelProps>(
  ({variant, scheme, className, children, ['data-component']: dataComponent, ...rest}, forwardedRef) => {
    const label = <VisuallyHidden className={classes.Label}>&nbsp;({children})</VisuallyHidden>

    const inferredVariant = variant || scheme || 'secondary'

    const counterProps = {
      ref: forwardedRef,
      ['aria-hidden']: 'true' as const,
      ['data-variant']: inferredVariant,
      ...rest,
    }

    return (
      <>
        <span
          {...counterProps}
          data-component={dataComponent ?? 'CounterLabel'}
          className={clsx(className, classes.CounterLabel)}
        >
          {children}
        </span>
        {label}
      </>
    )
  },
)

CounterLabel.displayName = 'CounterLabel'

export default CounterLabel
