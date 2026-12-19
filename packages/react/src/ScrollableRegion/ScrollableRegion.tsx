import React from 'react'
import {clsx} from 'clsx'
import {useOverflow} from '../hooks/useOverflow'
import {useMergedRefs} from '../hooks/useMergedRefs'
import classes from './ScrollableRegion.module.css'

type Labelled =
  | {
      /** Labels the region when it overflows. Provide either `aria-label` or `aria-labelledby`. */
      'aria-label': string
      'aria-labelledby'?: never
    }
  | {
      'aria-label'?: never
      /** Id of the element that labels the region when it overflows. Provide either `aria-label` or `aria-labelledby`. */
      'aria-labelledby': string
    }

type ScrollableRegionProps = React.ComponentPropsWithoutRef<'div'> & Labelled

const ScrollableRegion = React.forwardRef<HTMLDivElement, ScrollableRegionProps>(function ScrollableRegion(
  {'aria-label': label, 'aria-labelledby': labelledby, children, className, ...rest},
  forwardedRef,
) {
  const ref = React.useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(forwardedRef, ref)
  const hasOverflow = useOverflow(ref)
  const regionProps = hasOverflow
    ? {
        'aria-label': label,
        'aria-labelledby': labelledby,
        role: 'region',
        tabIndex: 0,
      }
    : {}

  return (
    <div
      {...rest}
      {...regionProps}
      ref={mergedRef}
      className={clsx(classes.ScrollableRegion, className)}
      data-component="ScrollableRegion"
    >
      {children}
    </div>
  )
})

export {ScrollableRegion}
export type {ScrollableRegionProps}
