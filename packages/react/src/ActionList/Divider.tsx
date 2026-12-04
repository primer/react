import React from 'react'
import {clsx} from 'clsx'
import classes from './ActionList.module.css'

export type ActionListDividerProps = React.ComponentPropsWithoutRef<'li'>

/**
 * Visually separates `Items` or `Groups` in an `ActionList`.
 */
export const Divider = Object.assign(
  React.forwardRef<HTMLLIElement, ActionListDividerProps>(function Divider({className, style, ...props}, ref) {
    return (
      <li
        {...props}
        ref={ref}
        className={clsx(className, classes.Divider)}
        style={style}
        aria-hidden="true"
        data-component="ActionList.Divider"
      />
    )
  }),
  {__SLOT__: Symbol('ActionList.Divider')},
)
