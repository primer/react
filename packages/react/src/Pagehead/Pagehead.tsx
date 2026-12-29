import type React from 'react'
import {clsx} from 'clsx'
import classes from './Pagehead.module.css'

const Pagehead = ({as: BaseComponent = 'div', className, ...rest}: PageheadProps) => {
  return <BaseComponent className={clsx(classes.Pagehead, className)} data-component="Pagehead" {...rest} />
}

/**
 * @deprecated
 */
export type PageheadProps = React.ComponentPropsWithoutRef<'div'> & {
  /**
   * Sets the underlying HTML tag for the component
   *
   * @default 'div'
   */
  as?: React.ElementType
}
export default Pagehead
