import React, {useEffect, type ComponentPropsWithoutRef, type ReactElement} from 'react'
import {warning} from '../utils/warning'
import {clsx} from 'clsx'
import classes from './Details.module.css'
import {useMergedRefs} from '../hooks/useMergedRefs'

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
   * Component to render as a summary. Intrinsic element names render a native summary.
   *
   * @default 'summary'
   */
  as?: As
  /** Content of the summary. */
  children?: React.ReactNode
} & React.ComponentPropsWithoutRef<React.ElementType extends As ? As : 'summary'>

function Summary<As extends React.ElementType>({as, children, ...props}: SummaryProps<As>) {
  const Component = typeof as === 'string' ? 'summary' : (as ?? 'summary')
  return (
    <Component as={Component === 'summary' ? null : 'summary'} {...props} data-component="Details.Summary">
      {children}
    </Component>
  )
}
Summary.displayName = 'Summary'

export {Summary}

const Details = Object.assign(Root, {
  Summary,
})

export type DetailsProps = ComponentPropsWithoutRef<'details'> & {
  'data-component'?: string
}
export default Details
