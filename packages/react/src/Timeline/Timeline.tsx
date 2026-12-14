import {clsx} from 'clsx'
import React from 'react'
import classes from './Timeline.module.css'
import type {TimelineBadgeVariants} from './constants'

type StyledTimelineProps = {
  /**
   * Clips the start, end, or both ends (`true` or `'both'`) of the timeline.
   * In item mode, `start` hides the leading connector and `end` removes the
   * space and line below the last badge.
   */
  clipSidebar?: boolean | 'start' | 'end' | 'both'
  /**
   * `continuous` draws one line through every item. `item` starts the line at
   * the first badge, puts spacing below each item, and lets each item control
   * the line from its badge to the next badge.
   * @default 'continuous'
   */
  connectorMode?: 'continuous' | 'item'
  /** In item mode, draws a short line above the first badge. */
  showLeadingConnector?: boolean
  /** Class name for custom styling */
  className?: string
}

export type TimelineProps = StyledTimelineProps & Omit<React.ComponentPropsWithoutRef<'ol'>, 'role'>

function resolveClipSidebar(clipSidebar: TimelineProps['clipSidebar']): string | undefined {
  if (clipSidebar === true || clipSidebar === 'both') return 'both'
  if (clipSidebar === 'start' || clipSidebar === 'end') return clipSidebar
  return undefined
}

const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>(
  ({clipSidebar, connectorMode, showLeadingConnector, className, ...props}, forwardRef) => {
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
        data-connector-mode={connectorMode}
        data-show-leading-connector={showLeadingConnector ? '' : undefined}
      />
    )
  },
)

Timeline.displayName = 'Timeline'

type StyledTimelineItemProps = {
  /** Reduces vertical padding and removes background from an item's badge. */
  condensed?: boolean
  /**
   * In item mode, draws the line from this badge to the next badge. Shown by
   * default when another item follows. The last item has no next badge, so
   * set this to `true` to continue its line past the end, such as for an open
   * history.
   */
  showConnectorLine?: boolean
  /** Class name for custom styling */
  className?: string
}

/**
 * @deprecated Use the `TimelineItemProps` type instead
 */
export type TimelineItemsProps = StyledTimelineItemProps & React.ComponentPropsWithoutRef<'li'>

export type TimelineItemProps = StyledTimelineItemProps & React.ComponentPropsWithoutRef<'li'>

const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(
  ({condensed, showConnectorLine, className, ...props}, forwardRef) => {
    return (
      <li
        {...props}
        className={clsx(className, 'Timeline-Item', classes.TimelineItem)}
        ref={forwardRef}
        data-condensed={condensed ? '' : undefined}
        data-show-connector-line={showConnectorLine}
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

const TimelineBadge = ({className, variant, ...props}: TimelineBadgeProps) => {
  return (
    <div className={classes.TimelineBadgeWrapper}>
      <div {...props} className={clsx(className, classes.TimelineBadge)} data-variant={variant} />
    </div>
  )
}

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
