import {clsx} from 'clsx'
import type React from 'react'
import {forwardRef} from 'react'
import classes from './TopicTagGroup.module.css'

type TopicTagGroupProps = React.HTMLAttributes<HTMLElement>

const TopicTagGroup = forwardRef<HTMLDivElement, TopicTagGroupProps>(function TopicTagGroup(
  {children, className, ...rest},
  ref,
) {
  return (
    <div data-component="TopicTag.Group" {...rest} ref={ref} className={clsx(className, classes.TopicTagGroup)}>
      {children}
    </div>
  )
})

export {TopicTagGroup}
export type {TopicTagGroupProps}
