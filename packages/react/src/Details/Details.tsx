import React, {useEffect, type ComponentPropsWithoutRef, type ReactElement} from 'react'
import {warning} from '../utils/warning'
import {clsx} from 'clsx'
import classes from './Details.module.css'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {fixedForwardRef} from '../utils/modern-polymorphic'

const Root = React.forwardRef<HTMLDetailsElement, DetailsProps>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ({className, children, 'data-component': dataComponent, ...rest}, forwardRef): ReactElement<any> => {
    const detailsRef = React.useRef<HTMLDetailsElement>(null)
    const ref = useMergedRefs(forwardRef, detailsRef)

    useEffect(() => {
      if (!__DEV__) {
        return
      }

      const {current: details} = detailsRef
      if (!details) {
        return
      }
      const summary = details.querySelector('summary:not([data-default-summary])')
      warning(
        summary === null,
        'The <Details> component must have a <summary> child component. You can either use <Details.Summary> or a native <summary> element.',
      )
    }, [])

    return (
      <details
        className={clsx(className, classes.Details)}
        {...rest}
        ref={ref}
        data-component={dataComponent ?? 'Details'}
      >
        {children}
      </details>
    )
  },
)

Root.displayName = 'Details'

export type SummaryProps<As extends React.ElementType> = {
  /**
   * HTML element to render summary as.
   *
   * @default 'summary'
   */
  as?: As
  /** Content of the summary. */
  children?: React.ReactNode
} & React.ComponentPropsWithoutRef<React.ElementType extends As ? As : 'summary'>

// Custom components receive `as="summary"`, so they render a summary element.
type SummaryElement<As extends React.ElementType> = React.ElementType extends As
  ? HTMLElement
  : As extends keyof React.JSX.IntrinsicElements
    ? React.ComponentRef<As>
    : HTMLElement

function SummaryImpl<As extends React.ElementType>(
  {as, children, ...props}: SummaryProps<As>,
  ref: React.ForwardedRef<SummaryElement<As>>,
) {
  const Component = as ?? 'summary'
  return (
    <Component
      as={Component === 'summary' ? null : 'summary'}
      {...props}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as React.ForwardedRef<any>}
      data-component="Details.Summary"
    >
      {children}
    </Component>
  )
}

/** The ref targets the rendered summary element (`summary` by default). */
const Summary = Object.assign(fixedForwardRef(SummaryImpl), {displayName: 'Summary'})

export {Summary}

const Details = Object.assign(Root, {
  Summary,
})

export type DetailsProps = ComponentPropsWithoutRef<'details'> & {
  'data-component'?: string
}
export default Details
