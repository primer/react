import {clsx} from 'clsx'
import React, {useMemo} from 'react'
import {useId} from '../hooks'
import classes from './Tooltip.module.css'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import {TooltipContext} from './TooltipContext'

/* Tooltip v1 */

/**
 * @deprecated
 */
export type TooltipProps = {
  /**
   * Sets where the tooltip renders in relation to the target.
   *
   * @default 'n'
   */
  direction?: 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'
  /**
   * The text displayed in the tooltip. It is also used as the tooltip's `aria-label`.
   */
  text?: string
  /**
   * When set to `true`, tooltip appears without any delay.
   */
  noDelay?: boolean
  /**
   * Aligns the tooltip to the left or right edge of the target.
   */
  align?: 'left' | 'right'
  /**
   * Use `true` to allow text within tooltip to wrap.
   */
  wrap?: boolean
} & React.ComponentProps<'span'>

/**
 * @deprecated
 */
const Tooltip = React.forwardRef(function Tooltip(
  {as: Component = 'span', direction = 'n', children, className, text, noDelay, align, wrap, id, ...rest},
  ref,
) {
  const tooltipId = useId(id)
  const tooltipClasses = clsx(className, classes.Tooltip, classes[`Tooltip--${direction}`], {
    [classes[`Tooltip--align${align === 'left' ? 'Left' : 'Right'}`]]: align,
    [classes['Tooltip--noDelay']]: noDelay,
    [classes['Tooltip--multiline']]: wrap,
    // maintaining feature parity with old classes
    [`tooltipped-${direction}`]: true,
    [`tooltipped-align-${align === 'left' ? 'left' : 'right'}-2`]: align,
    'tooltipped-no-delay': noDelay,
    'tooltipped-multiline': wrap,
  })

  const value = useMemo(() => ({tooltipId}), [tooltipId])
  return (
    // This provider is used to check if an icon button is wrapped with tooltip or not.
    <TooltipContext.Provider value={value}>
      <Component role="tooltip" aria-label={text} id={tooltipId} {...rest} className={tooltipClasses} ref={ref}>
        {children}
      </Component>
    </TooltipContext.Provider>
  )
}) as PolymorphicForwardRefComponent<'span', TooltipProps> & {
  alignments: string[]
  directions: string[]
}

Tooltip.alignments = ['left', 'right']

Tooltip.directions = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']

Tooltip.__SLOT__ = Symbol('Tooltip')

export default Tooltip
