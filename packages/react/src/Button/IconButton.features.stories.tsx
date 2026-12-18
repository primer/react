import preview from '../../.storybook/preview'
import {useState} from 'react'
import {HeartIcon, InboxIcon, ChevronDownIcon, DownloadIcon, BoldIcon} from '@primer/octicons-react'
import {IconButton} from '.'
import {ActionMenu} from '../ActionMenu'
import {ActionList} from '../ActionList'
import {Tooltip} from '../TooltipV2'

const meta = preview.meta({
  title: 'Components/IconButton/Features',
})

export const Primary = meta.story(() => <IconButton icon={<HeartIcon />} variant="primary" aria-label="Favorite" />)

export const Danger = meta.story(() => <IconButton icon={<HeartIcon />} variant="danger" aria-label="Favorite" />)

export const Invisible = meta.story(() => <IconButton icon={<HeartIcon />} variant="invisible" aria-label="Favorite" />)

export const Disabled = meta.story(() => <IconButton disabled icon={<HeartIcon />} aria-label="Favorite" />)

export const Small = meta.story(() => <IconButton size="small" icon={<HeartIcon />} aria-label="Favorite" />)

export const Medium = meta.story(() => <IconButton size="medium" icon={<HeartIcon />} aria-label="Favorite" />)

export const Large = meta.story(() => <IconButton size="large" icon={<HeartIcon />} aria-label="Favorite" />)

export const WithDescription = meta.story(() => (
  <IconButton icon={<InboxIcon />} aria-label="Notifications" description="You have no unread notifications." />
))

export const ExternalTooltip = meta.story(() => (
  <Tooltip text="this is a supportive description for icon button" direction="se">
    <IconButton icon={<HeartIcon />} aria-label="HeartIcon" />
  </Tooltip>
))

export const AsAMenuAnchor = meta.story(() => (
  <ActionMenu>
    <ActionMenu.Anchor>
      <IconButton icon={<ChevronDownIcon />} aria-label="Something" />
    </ActionMenu.Anchor>

    <ActionMenu.Overlay width="medium">
      <ActionList>
        <ActionList.Item onSelect={() => alert('Copy link clicked')}>
          Copy link
          <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
        </ActionList.Item>
        <ActionList.Item onSelect={() => alert('Quote reply clicked')}>
          Quote reply
          <ActionList.TrailingVisual>⌘Q</ActionList.TrailingVisual>
        </ActionList.Item>
        <ActionList.Item onSelect={() => alert('Edit comment clicked')}>
          Edit comment
          <ActionList.TrailingVisual>⌘E</ActionList.TrailingVisual>
        </ActionList.Item>
        <ActionList.Divider />
        <ActionList.Item variant="danger" onSelect={() => alert('Delete file clicked')}>
          Delete file
          <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
        </ActionList.Item>
      </ActionList>
    </ActionMenu.Overlay>
  </ActionMenu>
))

export const Loading = meta.story({
  render: () => <IconButton loading icon={<HeartIcon />} variant="primary" aria-label="Primary" />,
  parameters: {
    docs: {
      description: {
        story:
          'When `loading` is set, the button automatically renders a visually hidden live region that announces "Loading" to screen readers. Customize this text with the `loadingAnnouncement` prop. Because the announcement is built in, do not add your own separate `aria-live` loading message for the button — doing so would cause a duplicate announcement.',
      },
    },
  },
})

export const LoadingTrigger = meta.story(() => {
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = () => {
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
    }, 3000)
  }

  return <IconButton loading={isLoading} onClick={handleClick} icon={<DownloadIcon />} aria-label="Download" />
})
export const KeybindingHintOnDescription = meta.story(() => (
  <IconButton
    icon={<InboxIcon />}
    aria-label="Notifications"
    description="You have unread notifications"
    keybindingHint="G+N"
  />
))

export const KeybindingHint = meta.story(() => (
  <IconButton icon={<BoldIcon />} aria-label="Bold" keybindingHint="Mod+B" />
))

export const MultipleKeybindingHints = meta.story(() => (
  <IconButton icon={<BoldIcon />} aria-label="Bold" keybindingHint={['Mod+B', 'Control+B']} />
))

export const LongDelayedTooltip = meta.story(() => (
  // Ideal for cases where we don't want to show the tooltip immediately — for example, when the user is just passing over the element.
  <Tooltip text="This is a tooltip with 1200ms delay" delay="long">
    <IconButton icon={<HeartIcon />} aria-label="HeartIcon" />
  </Tooltip>
))
