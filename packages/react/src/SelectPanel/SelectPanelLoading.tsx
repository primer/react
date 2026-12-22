import React from 'react'
import {clsx} from 'clsx'
import Spinner from '../Spinner'
import {AriaStatus} from '../live-region'
import classes from './SelectPanel.module.css'

export interface SelectPanelLoadingProps extends React.ComponentPropsWithoutRef<'div'> {
  size?: 'inline' | 'full'
}

export const SelectPanelLoading = React.forwardRef<HTMLDivElement, SelectPanelLoadingProps>(function SelectPanelLoading(
  {children = 'Loading items...', size = 'full', className, hidden, ...props},
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      hidden={hidden}
      className={clsx(classes.Loading, className)}
      data-component="SelectPanel.Loading"
      data-size={size}
    >
      <Spinner size={size === 'inline' ? 'small' : 'medium'} srText={null} />
      <AriaStatus key={hidden ? 'hidden' : 'visible'} announceOnShow hidden={hidden} className={classes.MessageBody}>
        {children}
      </AriaStatus>
    </div>
  )
})
