import preview from '../../.storybook/preview'
import {useState} from 'react'
import {IconButton, Button} from '../Button'
import Link from '../Link'
import {ActionMenu} from '../ActionMenu'
import {ActionList} from '../ActionList'
import {VisuallyHidden} from '../VisuallyHidden'
import Octicon from '../Octicon'
import {Tooltip} from './Tooltip'
import {
  SearchIcon,
  BookIcon,
  CheckIcon,
  TriangleDownIcon,
  GitBranchIcon,
  InfoIcon,
  HeartIcon,
} from '@primer/octicons-react'
import classes from './Tooltip.features.stories.module.css'

const meta = preview.meta({
  title: 'Components/TooltipV2/Features',
  component: Tooltip,
})

function SaveDraftButton() {
  return (
    <div>
      <Tooltip.Trigger render={<Button>Save draft</Button>} />
    </div>
  )
}

export const PartsComposition = meta.story(() => {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className={classes.PaddedContainer}>
      <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
        <Tooltip.Root>
          <SaveDraftButton />
          <Tooltip.Popup direction="s" keybindingHint="Mod+S">
            Save changes locally
          </Tooltip.Popup>
        </Tooltip.Root>

        <Tooltip.Root disabled={menuOpen}>
          <ActionMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <ActionMenu.Anchor>
              <Tooltip.Trigger render={<Button trailingAction={TriangleDownIcon}>More actions</Button>} />
            </ActionMenu.Anchor>
            <ActionMenu.Overlay>
              <ActionList>
                <ActionList.Item>Preview draft</ActionList.Item>
                <ActionList.Item>Duplicate draft</ActionList.Item>
                <ActionList.Item variant="danger">Discard draft</ActionList.Item>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
          <Tooltip.Popup direction="s">More draft actions</Tooltip.Popup>
        </Tooltip.Root>
      </div>
    </div>
  )
})

export const AnchorHasMargin = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Tooltip is still centered">
      <Button className={classes.MarginLeftButton}>Button has 16px margin Left</Button>
    </Tooltip>
  </div>
))

export const LabelType = meta.story(() => (
  <div>
    <Tooltip text="Contribution Documentation for 'Primer React'" type="label">
      <Link href="https://github.com/primer/react/contributor-docs/CONTRIBUTING.md" className={classes.LabelLink}>
        <Octicon icon={BookIcon} className={classes.LabelIcon} />
      </Link>
    </Tooltip>
  </div>
))

// As a supplementary description for a button
export const DescriptionType = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Supplementary text" direction="n">
      <Button>Save</Button>
    </Tooltip>
  </div>
))

// As a supplementary description for a button
export const DescriptionTypeWithExternalDescription = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Supplementary text" direction="n">
      <Button aria-describedby="external-description">Save</Button>
    </Tooltip>
    <VisuallyHidden id="external-description">External description</VisuallyHidden>
  </div>
))

// As a supplementary description for an IconButton
export const IconButtonWithDescription = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Supplementary text for icon button" direction="e">
      <IconButton icon={SearchIcon} aria-label="Search" />
    </Tooltip>
  </div>
))

export const AllDirections = meta.story(() => (
  <div className={classes.AllDirectionsRow}>
    <Tooltip direction="n" text="Supplementary text">
      <Button>North</Button>
    </Tooltip>
    <Tooltip direction="s" text="Supplementary text">
      <Button>South</Button>
    </Tooltip>
    <Tooltip direction="e" text="Supplementary text">
      <Button>East</Button>
    </Tooltip>
    <Tooltip direction="w" text="Supplementary text">
      <Button>West</Button>
    </Tooltip>
    <Tooltip direction="ne" text="Supplementary text">
      <Button>North East</Button>
    </Tooltip>
    <Tooltip direction="nw" text="Supplementary text">
      <Button>North West</Button>
    </Tooltip>
    <Tooltip direction="se" text="Supplementary text">
      <Button>Southeast</Button>
    </Tooltip>
    <Tooltip direction="sw" text="Supplementary text">
      <Button>Southwest</Button>
    </Tooltip>
  </div>
))

export const MultilineText = meta.story(() => (
  <div>
    <Tooltip
      direction="e"
      text="Random long text that needs to be wrapped and be multipline and have some paddings around"
    >
      <Button>Multiline East</Button>
    </Tooltip>
  </div>
))

export const CalculatedDirection = meta.story(() => (
  <div className={classes.AllDirectionsRow}>
    <Tooltip direction="w" text="But appears in the east direction due to not having enough space in the west">
      <Button>West</Button>
    </Tooltip>

    <Tooltip text="The direction here is north by default but there is not enough space in the north therefore the tooltip appears in the south">
      <Button>North</Button>
    </Tooltip>
  </div>
))

export const OnActionMenuAnchor = meta.story(() => (
  <div className={classes.ActionMenuRow}>
    <ActionMenu>
      <ActionMenu.Anchor>
        <Tooltip text="Supplementary text to add here" direction="n">
          <Button leadingVisual={GitBranchIcon} trailingAction={TriangleDownIcon}>
            ActionMenu.Anchor w/ t
          </Button>
        </Tooltip>
      </ActionMenu.Anchor>
      <ActionMenu.Overlay width="medium">
        <ActionList>
          <ActionList.Item onSelect={() => alert('Main')}>
            <ActionList.LeadingVisual>
              <CheckIcon />
            </ActionList.LeadingVisual>
            main <ActionList.TrailingVisual>default</ActionList.TrailingVisual>
          </ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 1')}>branch-1</ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 2')}>branch-2</ActionList.Item>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
    <ActionMenu>
      <Tooltip text="Supplementary text to add here" direction="n">
        <ActionMenu.Button leadingVisual={GitBranchIcon}>ActionMenu.Button w/ t</ActionMenu.Button>
      </Tooltip>
      <ActionMenu.Overlay width="medium">
        <ActionList>
          <ActionList.Item onSelect={() => alert('Main')}>
            <ActionList.LeadingVisual>
              <CheckIcon />
            </ActionList.LeadingVisual>
            main <ActionList.TrailingVisual>default</ActionList.TrailingVisual>
          </ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 1')}>branch-1</ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 2')}>branch-2</ActionList.Item>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
    <ActionMenu>
      <ActionMenu.Anchor>
        <Button leadingVisual={GitBranchIcon} trailingAction={TriangleDownIcon}>
          ActionMenu.Anchor
        </Button>
      </ActionMenu.Anchor>
      <ActionMenu.Overlay width="medium">
        <ActionList>
          <ActionList.Item onSelect={() => alert('Main')}>
            <ActionList.LeadingVisual>
              <CheckIcon />
            </ActionList.LeadingVisual>
            main <ActionList.TrailingVisual>default</ActionList.TrailingVisual>
          </ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 1')}>branch-1</ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 2')}>branch-2</ActionList.Item>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
    <ActionMenu>
      <ActionMenu.Button leadingVisual={GitBranchIcon}>ActionMenu.Button</ActionMenu.Button>

      <ActionMenu.Overlay width="medium">
        <ActionList>
          <ActionList.Item onSelect={() => alert('Main')}>
            <ActionList.LeadingVisual>
              <CheckIcon />
            </ActionList.LeadingVisual>
            main <ActionList.TrailingVisual>default</ActionList.TrailingVisual>
          </ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 1')}>branch-1</ActionList.Item>
          <ActionList.Item onSelect={() => alert('Branch 2')}>branch-2</ActionList.Item>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  </div>
))

export const KeybindingHint = meta.story(() => (
  <div className={classes.KeybindingHintContainer}>
    <Tooltip text="Learn more" keybindingHint="Shift+?" type="label">
      <Link href="#">
        <InfoIcon />
      </Link>
    </Tooltip>
  </div>
))

export const WithMediumDelay = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Tooltip is delayed by 400ms" delay="medium">
      <Button>With delay</Button>
    </Tooltip>
  </div>
))

export const WithLongDelay = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="Tooltip is delayed by 1200ms" delay="long">
      <IconButton icon={HeartIcon} variant="invisible" aria-label="Favorite" />
    </Tooltip>
  </div>
))

// An empty `text` turns the tooltip off without unmounting the trigger, so the trigger keeps focus
export const ConditionalText = meta.story(() => {
  const [showTooltip, setShowTooltip] = useState(true)
  return (
    <div className={classes.PaddedContainer}>
      <Tooltip text={showTooltip ? 'Press to turn this tooltip off' : ''}>
        <Button onClick={() => setShowTooltip(!showTooltip)}>Toggle tooltip</Button>
      </Tooltip>
    </div>
  )
})
