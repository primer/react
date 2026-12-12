import React from 'react'
import {clsx} from 'clsx'
import Spinner from '../Spinner'
import {AriaStatus} from '../live-region'
import classes from './SelectPanel.module.css'
import {Part, PartElement, type PartProps, type PartComponent} from '../internal/components/Part'

export interface LoadingOwnProps {
  size?: 'inline' | 'full'
}
export type SelectPanelLoadingProps = PartProps<'div', LoadingOwnProps, object>

export const SelectPanelLoading = React.forwardRef<HTMLDivElement, SelectPanelLoadingProps>(function SelectPanelLoading(
  {as, render, children = 'Loading items...', size = 'full', className, hidden, ...props},
  ref,
) {
  return (
    <Part as={as} render={render} defaultAs="div" state={{}}>
      <PartElement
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
      </PartElement>
    </Part>
  )
}) as PartComponent<'div', LoadingOwnProps, object>
