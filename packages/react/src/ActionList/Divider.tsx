import React from 'react'
import {clsx} from 'clsx'
import classes from './ActionList.module.css'

export type ActionListDividerProps = React.LiHTMLAttributes<HTMLLIElement>

/**
 * Visually separates `Items` or `Groups` in an `ActionList`.
 */
export const Divider = Object.assign(
  React.forwardRef<HTMLLIElement, ActionListDividerProps>(({className, style, ...props}, ref) => {
    return (
      <li
        ref={ref}
        className={clsx(className, classes.Divider)}
        style={style}
        {...props}
        aria-hidden="true"
        data-component="ActionList.Divider"
      />
    )
  }),
  {__SLOT__: Symbol('ActionList.Divider')},
)
