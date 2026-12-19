import preview from '../../.storybook/preview'
import {
  EyeIcon,
  TriangleDownIcon,
  HeartIcon,
  DownloadIcon,
  CommentIcon,
  GearIcon,
  InboxIcon,
  KebabHorizontalIcon,
} from '@primer/octicons-react'
import {useState} from 'react'
import {Button, IconButton} from '.'
import {Stack} from '../Stack/Stack'
import {announce} from '@primer/live-region-element'
import {Tooltip} from '../TooltipV2/Tooltip'
import {KeybindingHint} from '../KeybindingHint'
import VisuallyHidden from '../_VisuallyHidden'

const meta = preview.meta({
  title: 'Components/Button/Features',
})

export const Primary = meta.story(() => <Button variant="primary">Primary</Button>)

export const Danger = meta.story(() => <Button variant="danger">Danger</Button>)

export const Invisible = meta.story(() => <Button variant="invisible">Invisible</Button>)

export const Link = meta.story(() => <Button variant="link">Button that looks like a link</Button>)

export const LeadingVisual = meta.story(() => <Button leadingVisual={HeartIcon}>Leading visual</Button>)

export const TrailingVisual = meta.story(() => <Button trailingVisual={EyeIcon}>Trailing visual</Button>)

export const NotificationIndicator = meta.story(() => (
  <Stack gap="spacious">
    <Stack gap="condensed">
      <div>
        <strong>Indicator on button boundary</strong>
        <div>Use when the notification applies to the whole control.</div>
      </div>
      <Stack direction="horizontal" gap="normal">
        <IconButton icon={InboxIcon} aria-label="Inbox (new activity)" notificationIndicator="button" />
      </Stack>
    </Stack>
    <Stack gap="condensed">
      <div>
        <strong>Indicator on icon or leading visual</strong>
        <div>Use the leading visual for Button and the icon for IconButton.</div>
      </div>
      <Stack direction="horizontal" gap="normal">
        <Button
          leadingVisual={GearIcon}
          aria-label="Saved view menu (update available)"
          notificationIndicator="leadingVisual"
        >
          View
        </Button>
        <IconButton icon={KebabHorizontalIcon} aria-label="More options (new activity)" notificationIndicator="icon" />
      </Stack>
    </Stack>
  </Stack>
))

const AccessibilityNote = () => {
  {
    return (
      <>
        <p>
          <b>Accessibility note</b>: If a button is dynamically updated to communicate a change (e.g. an action was
          successful), please make sure that this is also properly communicated to screen reader users. This may not
          happen reliably without additional markup considerations. Make sure to choose an approach that is appropriate
          for your usecase.
        </p>
        <p>
          Learn more about at{' '}
          <a
            style={{color: 'var(--fgColor-link)', textDecoration: 'underline'}}
            href="https://github.com/github/accessibility/blob/8b300b36d8bca28fd5e3e70ffa077a6f8ee65c05/docs/wiki/screen-reader-testing/dynamically-updated-buttons-support-april-2024.md"
          >
            Staff-only: Dynamically updated button labels
          </a>
          .
        </p>
      </>
    )
  }
}
export const TrailingCounter = meta.story(() => {
  const [count, setCount] = useState(0)
  const onClick = () => {
    setCount(count + 1)
    announce(`Watch ${count + 1}`)
  }
  return (
    <>
      <Button onClick={onClick} count={count}>
        Watch
      </Button>
      <AccessibilityNote />
      <p>In this example, a live region has been implemented to communicate the change.</p>
    </>
  )
})

export const TrailingCounterWithNoText = meta.story(() => (
  <Button aria-label="3 comments" leadingVisual={CommentIcon} count={3} />
))

export const TrailingCounterWithHumanFormat = meta.story(() => (
  <Button aria-label="3.2k comments" leadingVisual={CommentIcon} count="3.2k" />
))

export const TrailingCounterAllVariants = meta.story(() => {
  const [count, setCount] = useState(0)
  const onClick = () => {
    setCount(count + 1)
    announce(`Watch ${count + 1}`)
  }
  return (
    <>
      <Stack gap="normal" wrap="wrap" direction="horizontal">
        <Button onClick={onClick} count={count}>
          Watch
        </Button>
        <Button onClick={onClick} count={count}>
          Watch
        </Button>
        <Button onClick={onClick} count={count}>
          Watch
        </Button>
        <Button onClick={onClick} variant="primary" disabled count={count}>
          Watch
        </Button>
        <Button onClick={onClick} variant="danger" count={count}>
          Watch
        </Button>
        <Button onClick={onClick} variant="danger" disabled count={count}>
          Watch
        </Button>
        <Button onClick={onClick} variant="invisible" count={count}>
          Watch
        </Button>
        <Button onClick={onClick} variant="invisible" disabled count={count}>
          Watch
        </Button>
      </Stack>
      <AccessibilityNote />
      <p>In these examples, a live region has been implemented to communicate the change.</p>
    </>
  )
})

export const TrailingAction = meta.story(() => <Button trailingAction={TriangleDownIcon}>Trailing action</Button>)

export const Block = meta.story(() => <Button block>Default</Button>)

export const Disabled = meta.story(() => (
  <div style={{display: 'flex', flexWrap: 'wrap', flexDirection: 'row', gap: '1rem'}}>
    <Button disabled>Default</Button>
    <Button variant="primary" disabled>
      Primary
    </Button>
    <Button variant="danger" disabled>
      Danger
    </Button>
    <Button variant="invisible" disabled>
      Invisible
    </Button>
  </div>
))

export const Inactive = meta.story(() => (
  <div style={{display: 'flex', flexWrap: 'wrap', flexDirection: 'row', gap: '1rem'}}>
    <VisuallyHidden id="inactive-state">Inactive</VisuallyHidden>
    <Button inactive aria-describedby="inactive-state">
      Default
    </Button>
    <Button variant="primary" inactive aria-describedby="inactive-state">
      Primary
    </Button>
    <Button variant="danger" inactive aria-describedby="inactive-state">
      Danger
    </Button>
    <Button variant="invisible" inactive aria-describedby="inactive-state">
      Invisible
    </Button>
  </div>
))

export const Small = meta.story(() => <Button size="small">Default</Button>)

export const Medium = meta.story(() => <Button size="medium">Default</Button>)

export const Large = meta.story(() => <Button size="large">Default</Button>)

export const Loading = meta.story({
  render: () => (
    <div style={{display: 'flex', flexDirection: 'row', gap: '1rem'}}>
      <Button loading>Default</Button>
      <Button variant="primary" loading>
        Primary
      </Button>
      <Button variant="danger" loading>
        Danger
      </Button>
      <Button variant="invisible" loading>
        Invisible
      </Button>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'When `loading` is set, the button automatically renders a visually hidden live region that announces "Loading" to screen readers. Because this announcement is built in, do not add your own separate `aria-live` loading message for the button — doing so would cause a duplicate announcement.',
      },
    },
  },
})

export const LoadingCustomAnnouncement = meta.story({
  render: () => (
    <Button loading loadingAnnouncement="This is a custom loading announcement">
      Default
    </Button>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Use the `loadingAnnouncement` prop to customize the text announced to screen readers when the button enters its loading state. This replaces the default "Loading" announcement.',
      },
    },
  },
})

export const LoadingWithLeadingVisual = meta.story(() => (
  <Button loading leadingVisual={DownloadIcon}>
    Export
  </Button>
))

export const LoadingWithTrailingVisual = meta.story(() => (
  <Button loading trailingVisual={DownloadIcon}>
    Export
  </Button>
))

export const LoadingWithTrailingAction = meta.story(() => (
  <Button loading trailingAction={TriangleDownIcon}>
    Export dropdown
  </Button>
))

export const LoadingTrigger = meta.story(() => {
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = () => {
    setIsLoading(true)
  }

  return (
    <Button loading={isLoading} onClick={handleClick} leadingVisual={DownloadIcon}>
      Export
    </Button>
  )
})

export const LabelWrap = meta.story(() => {
  return (
    <Stack style={{width: '200px'}}>
      <Button labelWrap>This button label will wrap if the label is too long</Button>
      <Button size="small" labelWrap>
        This small button label will wrap if the label is too long
      </Button>
      <Button size="large" labelWrap>
        This large button label will wrap if the label is too long
      </Button>
      <Button labelWrap leadingVisual={HeartIcon} trailingVisual={EyeIcon}>
        This button label will wrap if the label is too long
      </Button>
    </Stack>
  )
})

export const InactiveButtonWithTooltip = meta.story(() => (
  <Tooltip text="Action unavailable: an error occurred while loading repository permissions" direction="n">
    <Button inactive>Review changes</Button>
  </Tooltip>
))

export const ExpandedButton = meta.story(() => (
  <Stack align="start">
    <Button aria-expanded trailingAction={TriangleDownIcon}>
      Review changes
    </Button>
    <Button aria-expanded trailingAction={TriangleDownIcon} variant="primary">
      Review changes
    </Button>
    <Button aria-expanded trailingAction={TriangleDownIcon} variant="invisible">
      Review changes
    </Button>
    <Button aria-expanded trailingAction={TriangleDownIcon} variant="danger">
      Review changes
    </Button>
  </Stack>
))

export const KeybindingHintBasic = meta.story(() => (
  <Button trailingVisual={() => <KeybindingHint keys="Mod+S" />}>Save</Button>
))

export const KeybindingHintAllVariants = meta.story(() => (
  <Stack>
    <Stack gap="normal" wrap="wrap" direction="horizontal">
      <Button trailingVisual={() => <KeybindingHint keys="Mod+S" />}>Default</Button>
      <Button disabled trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
        Default disabled
      </Button>
      <Button inactive trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
        Default inactive
      </Button>
    </Stack>
    <Stack gap="normal" wrap="wrap" direction="horizontal">
      <Button variant="primary" trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Primary
      </Button>
      <Button variant="primary" disabled trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Primary disabled
      </Button>
      <Button variant="primary" inactive trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Primary inactive
      </Button>
    </Stack>
    <Stack gap="normal" wrap="wrap" direction="horizontal">
      <Button variant="danger" trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Danger
      </Button>
      <Button variant="danger" disabled trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Danger disabled
      </Button>
      <Button variant="danger" inactive trailingVisual={() => <KeybindingHint keys="Mod+S" variant="onEmphasis" />}>
        Danger inactive
      </Button>
    </Stack>
    <Stack gap="normal" wrap="wrap" direction="horizontal">
      <Button variant="invisible" trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
        Invisible
      </Button>
      <Button variant="invisible" disabled trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
        Invisible disabled
      </Button>
      <Button variant="invisible" inactive trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
        Invisible inactive
      </Button>
    </Stack>
  </Stack>
))

export const KeybindingHintAllSizes = meta.story(() => (
  <Stack gap="normal" wrap="wrap" direction="horizontal">
    <Button size="small" trailingVisual={() => <KeybindingHint keys="Mod+S" size="small" />}>
      Save
    </Button>
    <Button size="medium" trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
      Save
    </Button>
    <Button size="large" trailingVisual={() => <KeybindingHint keys="Mod+S" />}>
      Save
    </Button>
  </Stack>
))

export const KeybindingHintWithLeadingVisual = meta.story(() => (
  <Button leadingVisual={DownloadIcon} trailingVisual={() => <KeybindingHint keys="Mod+D" />}>
    Download
  </Button>
))

export const KeybindingHintSequence = meta.story(() => (
  <Button variant="primary" trailingVisual={() => <KeybindingHint keys="G N" variant="onEmphasis" />}>
    Go to notifications
  </Button>
))

export const KeybindingHintSeparateHints = meta.story(() => (
  <Button
    trailingVisual={() => (
      <span>
        <KeybindingHint keys="G" />
        <KeybindingHint keys="N" />
      </span>
    )}
  >
    Go to notifications
  </Button>
))

export const KeybindingHintNestedWrappers = meta.story(() => (
  <Button
    trailingVisual={() => (
      <span>
        <span>
          <KeybindingHint keys="G" />
        </span>
      </span>
    )}
  >
    Go to notifications
  </Button>
))

export const KeybindingHintWithHiddenSiblings = meta.story(() => (
  <Button
    trailingVisual={() => (
      <>
        <VisuallyHidden>(</VisuallyHidden>
        <KeybindingHint keys="Mod+Enter" />
        <VisuallyHidden>)</VisuallyHidden>
      </>
    )}
  >
    Go to notifications
  </Button>
))

export const KeybindingHintLink = meta.story(() => (
  <Button variant="link" trailingVisual={() => <KeybindingHint keys="G" />}>
    Go to notifications
  </Button>
))

export const KeybindingHintLinkLarge = meta.story(() => (
  <Button variant="link" size="large" trailingVisual={() => <KeybindingHint keys="G" />}>
    Go to notifications
  </Button>
))

export const KeybindingHintIconOnlyCounter = meta.story(() => (
  <Button
    aria-label="Notifications"
    leadingVisual={InboxIcon}
    count={3}
    trailingVisual={() => <KeybindingHint keys="G" />}
  />
))

export const KeybindingHintWithTrailingAction = meta.story(() => (
  <Button trailingVisual={() => <KeybindingHint keys="G" />} trailingAction={TriangleDownIcon}>
    Go to notifications
  </Button>
))

export const KeybindingHintWithLoading = meta.story(() => {
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = () => {
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
    }, 1000000)
  }

  return (
    <Button
      variant="primary"
      trailingVisual={() => <KeybindingHint keys="Mod+Enter" variant="onEmphasis" />}
      loading={isLoading}
      onClick={handleClick}
    >
      Submit
    </Button>
  )
})
