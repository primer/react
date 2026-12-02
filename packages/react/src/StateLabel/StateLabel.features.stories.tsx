import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import StateLabel from './StateLabel'
import VisuallyHidden from '../_VisuallyHidden'

const meta = preview.type<{args: ComponentProps<typeof StateLabel>}>().meta({
  title: 'Components/StateLabel/Features',
  component: StateLabel,
})

export const IssueOpened = meta.story(() => <StateLabel status="issueOpened">Open</StateLabel>)
export const IssueClosed = meta.story(() => <StateLabel status="issueClosed">Closed</StateLabel>)
export const IssueClosedNotPlanned = meta.story(() => <StateLabel status="issueClosedNotPlanned">Closed</StateLabel>)
export const IssueDraft = meta.story(() => <StateLabel status="issueDraft">Draft</StateLabel>)

export const PullOpened = meta.story(() => <StateLabel status="pullOpened">Open</StateLabel>)
export const PullClosed = meta.story(() => <StateLabel status="pullClosed">Closed</StateLabel>)
export const PullMerged = meta.story(() => <StateLabel status="pullMerged">Merged</StateLabel>)
export const Queued = meta.story(() => <StateLabel status="pullQueued">Queued</StateLabel>)
export const Draft = meta.story(() => <StateLabel status="draft">Draft</StateLabel>)
export const Unavailable = meta.story(() => <StateLabel status="unavailable">Unavailable</StateLabel>)

export const AlertOpened = meta.story(() => <StateLabel status="alertOpened">Open</StateLabel>)
export const AlertFixed = meta.story(() => <StateLabel status="alertFixed">Fixed</StateLabel>)
export const AlertDismissed = meta.story(() => <StateLabel status="alertDismissed">Dismissed</StateLabel>)
export const AlertClosed = meta.story(() => <StateLabel status="alertClosed">Closed</StateLabel>)
export const Archived = meta.story(() => <StateLabel status="archived">Archived</StateLabel>)

export const Open = meta.story(() => (
  <StateLabel status="open">
    {/* Because open is a generic status, a visually hidden text could be added to specify the type of the artifact */}
    <VisuallyHidden>Milestone</VisuallyHidden>
    Open
  </StateLabel>
))
export const Closed = meta.story(() => <StateLabel status="closed">Closed</StateLabel>)

export const Small = meta.story(() => (
  <StateLabel status="issueOpened" size="small">
    Open
  </StateLabel>
))
