import {
  ArchiveIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  GitPullRequestClosedIcon,
  GitPullRequestDraftIcon,
  IssueClosedIcon,
  SkipIcon,
  IssueDraftIcon,
  IssueOpenedIcon,
  GitMergeQueueIcon,
  AlertIcon,
  ShieldIcon,
  ShieldCheckIcon,
  ShieldSlashIcon,
  ShieldXIcon,
} from '@primer/octicons-react'
import type React from 'react'
import {forwardRef} from 'react'
import {clsx} from 'clsx'
import Octicon from '../Octicon'
import classes from './StateLabel.module.css'

const octiconMap = {
  issueOpened: IssueOpenedIcon,
  pullOpened: GitPullRequestIcon,
  issueClosed: IssueClosedIcon,
  issueClosedNotPlanned: SkipIcon,
  pullClosed: GitPullRequestClosedIcon,
  pullMerged: GitMergeIcon,
  draft: GitPullRequestDraftIcon,
  issueDraft: IssueDraftIcon,
  pullQueued: GitMergeQueueIcon,
  unavailable: AlertIcon,
  alertOpened: ShieldIcon,
  alertFixed: ShieldCheckIcon,
  alertDismissed: ShieldSlashIcon,
  alertClosed: ShieldXIcon,
  open: null,
  closed: null,
  archived: ArchiveIcon,
}

const labelMap: Record<
  keyof typeof octiconMap,
  'Issue' | 'Issue, not planned' | 'Pull request' | 'Alert' | 'Archived' | ''
> = {
  issueOpened: 'Issue',
  pullOpened: 'Pull request',
  issueClosed: 'Issue',
  issueClosedNotPlanned: 'Issue, not planned',
  pullClosed: 'Pull request',
  pullMerged: 'Pull request',
  draft: 'Pull request',
  issueDraft: 'Issue',
  pullQueued: 'Pull request',
  unavailable: '',
  alertOpened: 'Alert',
  alertFixed: 'Alert',
  alertDismissed: 'Alert',
  alertClosed: 'Alert',
  archived: 'Archived',
  open: '',
  closed: '',
}

export type StateLabelProps = React.HTMLAttributes<HTMLSpanElement> & {
  /**
   * The size of the label.
   *
   * @default 'medium'
   */
  size?: 'small' | 'medium'
  /**
   * Use `size` instead.
   *
   * @default 'normal'
   * @deprecated use size property with value 'small' or 'medium' instead
   */
  variant?: 'normal' | 'small' // kept for backwards compatibility
  /** The status to display, which sets the label's icon, color and accessible label. */
  status: keyof typeof octiconMap
}

const StateLabel = forwardRef<HTMLSpanElement, StateLabelProps>(
  ({children, status, size, variant, className, ...rest}, ref) => {
    // Open and closed statuses, we don't want to show an icon
    const noIconStatus = status === 'open' || status === 'closed'

    // Prefer size, but maintain backwards compatibility for variant
    const inferredSize = size || (variant === 'small' ? 'small' : 'medium')

    return (
      <span
        {...rest}
        ref={ref}
        className={clsx(classes.StateLabel, className)}
        data-component="StateLabel"
        data-size={inferredSize}
        data-status={status}
      >
        {!noIconStatus && (
          <Octicon
            data-size-small={inferredSize === 'small' ? '' : undefined}
            icon={octiconMap[status]}
            aria-label={labelMap[status]}
            className={classes.Icon}
          />
        )}
        {children}
      </span>
    )
  },
)

StateLabel.displayName = 'StateLabel'

export default StateLabel
