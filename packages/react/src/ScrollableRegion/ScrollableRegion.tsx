import React from 'react'
import {clsx} from 'clsx'
import {useOverflow} from '../hooks/useOverflow'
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

function ScrollableRegion({
  'aria-label': label,
  'aria-labelledby': labelledby,
  children,
  className,
  ...rest
}: ScrollableRegionProps) {
  const ref = React.useRef(null)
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
      ref={ref}
      className={clsx(classes.ScrollableRegion, className)}
      data-component="ScrollableRegion"
    >
      {children}
    </div>
  )
}

export {ScrollableRegion}
export type {ScrollableRegionProps}
