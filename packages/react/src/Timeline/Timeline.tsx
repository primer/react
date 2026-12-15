import {clsx} from 'clsx'
import React from 'react'
import classes from './Timeline.module.css'
import type {TimelineBadgeVariants} from './constants'

type StyledTimelineProps = {
  /**
   * Controls which ends of the sidebar are clipped. When set to `true` or `'both'`, hides the sidebar above the first
   * and below the last Timeline.Item. Use `'start'` to only clip the top or `'end'` to only clip the bottom.
   */
  clipSidebar?: boolean | 'start' | 'end' | 'both'
  /** Class name for custom styling */
  className?: string
}

export type TimelineProps = StyledTimelineProps & Omit<React.ComponentPropsWithoutRef<'ol'>, 'role'>

function resolveClipSidebar(clipSidebar: TimelineProps['clipSidebar']): string | undefined {
  if (clipSidebar === true || clipSidebar === 'both') return 'both'
  if (clipSidebar === 'start' || clipSidebar === 'end') return clipSidebar
  return undefined
}

const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>(({clipSidebar, className, ...props}, forwardRef) => {
  const resolvedClipSidebar = resolveClipSidebar(clipSidebar)

  return (
    // Explicit role restores list semantics in Safari/VoiceOver, which strips
    // them when list-style: none is applied (WebKit intentional behaviour).
    // eslint-disable-next-line jsx-a11y/no-redundant-roles
    <ol
      {...props}
      role="list"
      className={clsx(className, classes.Timeline)}
      ref={forwardRef}
      data-clip-sidebar={resolvedClipSidebar}
    />
  )
})

Timeline.displayName = 'Timeline'

type StyledTimelineItemProps = {
  /** Reduces vertical padding and removes background from an item's badge. */
  condensed?: boolean
  /** Class name for custom styling */
  className?: string
}

/**
 * @deprecated Use the `TimelineItemProps` type instead
 */
export type TimelineItemsProps = StyledTimelineItemProps & React.ComponentPropsWithoutRef<'li'>

export type TimelineItemProps = StyledTimelineItemProps & React.ComponentPropsWithoutRef<'li'>

const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(
  ({condensed, className, ...props}, forwardRef) => {
    return (
      <li
        {...props}
        className={clsx(className, 'Timeline-Item', classes.TimelineItem)}
        ref={forwardRef}
        data-condensed={condensed ? '' : undefined}
      />
    )
  },
)

TimelineItem.displayName = 'TimelineItem'

export type TimelineBadgeVariant = (typeof TimelineBadgeVariants)[number]

export type TimelineBadgeProps = {
  /** Content of the badge, typically an `Octicon`. */
  children?: React.ReactNode
  /** Class name for custom styling */
  className?: string
  /** The color variant of the badge */
  variant?: TimelineBadgeVariant
} & React.ComponentPropsWithoutRef<'div'>

/** The ref targets the inner badge `div` that receives `className` and props. */
const TimelineBadge = React.forwardRef<HTMLDivElement, TimelineBadgeProps>(
  ({className, variant, ...props}, forwardRef) => {
    return (
      <div className={classes.TimelineBadgeWrapper}>
        <div {...props} className={clsx(className, classes.TimelineBadge)} data-variant={variant} ref={forwardRef} />
      </div>
    )
  },
)

TimelineBadge.displayName = 'Timeline.Badge'

export type TimelineBodyProps = {
  /** Class name for custom styling */
  className?: string
} & React.ComponentPropsWithoutRef<'div'>

const TimelineBody = React.forwardRef<HTMLDivElement, TimelineBodyProps>(({className, ...props}, forwardRef) => {
  return <div {...props} className={clsx(className, classes.TimelineBody)} ref={forwardRef} />
})

TimelineBody.displayName = 'TimelineBody'

export type TimelineBreakProps = {
  /** Class name for custom styling */
  className?: string
} & Omit<React.ComponentPropsWithoutRef<'li'>, 'role'>

const TimelineBreak = React.forwardRef<HTMLLIElement, TimelineBreakProps>(({className, ...props}, forwardRef) => {
  return <li {...props} className={clsx(className, classes.TimelineBreak)} ref={forwardRef} role="presentation" />
})

TimelineBreak.displayName = 'TimelineBreak'

export type TimelineActionsProps = {
  /** Class name for custom styling */
  className?: string
} & React.ComponentPropsWithoutRef<'div'>

const TimelineActions = React.forwardRef<HTMLDivElement, TimelineActionsProps>(({className, ...props}, forwardRef) => {
  return <div {...props} className={clsx(className, classes.TimelineItemActions)} ref={forwardRef} />
})

TimelineActions.displayName = 'Timeline.Actions'

export type TimelineAvatarProps = {
  /** Class name for custom styling */
  className?: string
} & React.ComponentPropsWithoutRef<'div'>

const TimelineAvatar = React.forwardRef<HTMLDivElement, TimelineAvatarProps>(({className, ...props}, forwardRef) => {
  return <div {...props} className={clsx(className, classes.TimelineItemAvatar)} ref={forwardRef} />
})

TimelineAvatar.displayName = 'Timeline.Avatar'

export default Object.assign(Timeline, {
  Item: TimelineItem,
  Avatar: TimelineAvatar,
  Badge: TimelineBadge,
  Body: TimelineBody,
  Break: TimelineBreak,
  Actions: TimelineActions,
})
