import preview from '../../.storybook/preview'
import React, {useState, useCallback} from 'react'
import {flushSync} from 'react-dom'
import {expect, userEvent, within} from 'storybook/test'
import {ActionMenu} from '.'
import {ActionList} from '../ActionList'
import {Button, IconButton} from '../Button'
import FormControl from '../FormControl'
import TextInput from '../TextInput'
import {Dialog} from '../Dialog'
import Text from '../Text'
import {
  GearIcon,
  MilestoneIcon,
  KebabHorizontalIcon,
  IssueOpenedIcon,
  TableIcon,
  PeopleIcon,
  TypographyIcon,
  NumberIcon,
  CalendarIcon,
  XIcon,
  CheckIcon,
  CopyIcon,
  ArchiveIcon,
  BookIcon,
  CommentIcon,
  RocketIcon,
  WorkflowIcon,
} from '@primer/octicons-react'
import type {AnchorPosition, AnchorSide} from '@primer/behaviors'
import classes from './ActionMenu.examples.stories.module.css'

const meta = preview.meta({
  title: 'Components/ActionMenu/Examples',
})
export const GroupsAndDescriptions = meta.story(() => {
  const milestones = [
    {name: 'FY21 - Q2', due: 'December 31, 2021', progress: 90},
    {name: 'FY22 - Q3', due: 'March 31, 2022', progress: 10},
    {name: 'FY23 - Q1', due: 'June 30, 2022', progress: 0},
    {name: 'FY23 - Q2', due: 'December 30, 2022', progress: 0},
  ]

  const [selectedMilestone, setSelectedMilestone] = React.useState<(typeof milestones)[0] | undefined>(milestones[2])

  return (
    <ActionMenu open>
      <ActionMenu.Button variant="default">
        <span className={classes.Milestone}>Milestone:</span> {selectedMilestone?.name || 'Make a selection'}
      </ActionMenu.Button>
      <ActionMenu.Overlay width="medium">
        <ActionList selectionVariant="single" showDividers>
          <ActionList.Group>
            <ActionList.GroupHeading>Open</ActionList.GroupHeading>
            {milestones
              .filter(milestone => !milestone.name.includes('21'))
              .map((milestone, index) => (
                <ActionList.Item
                  key={index}
                  selected={milestone.name === selectedMilestone?.name}
                  onSelect={() => setSelectedMilestone(milestone)}
                >
                  <ActionList.LeadingVisual>
                    <MilestoneIcon />
                  </ActionList.LeadingVisual>
                  {milestone.name}
                  <ActionList.Description variant="block">Due by {milestone.due}</ActionList.Description>
                </ActionList.Item>
              ))}
          </ActionList.Group>
          <ActionList.Group>
            <ActionList.GroupHeading>Closed</ActionList.GroupHeading>
            {milestones
              .filter(milestone => milestone.name.includes('21'))
              .map((milestone, index) => (
                <ActionList.Item
                  key={index}
                  selected={milestone.name === selectedMilestone?.name}
                  onSelect={() => setSelectedMilestone(milestone)}
                >
                  <ActionList.LeadingVisual>
                    <MilestoneIcon />
                  </ActionList.LeadingVisual>
                  {milestone.name}
                  <ActionList.Description variant="block">Due by {milestone.due}</ActionList.Description>
                </ActionList.Item>
              ))}
          </ActionList.Group>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
})

export const CustomOverlayProps = meta.story(() => {
  const [open, setOpen] = React.useState(false)

  return (
    <div className={classes.CenteredFlexContainer}>
      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button>Menu</ActionMenu.Button>
        <ActionMenu.Overlay width="large" align="center" preventOverflow={false}>
          <ActionList>
            <ActionList.Item>Option 1</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </div>
  )
})

export const FullScreen = meta.story(() => {
  const [open, setOpen] = React.useState(false)

  return (
    <div className={classes.CenteredFlexContainer}>
      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button>Menu</ActionMenu.Button>
        <ActionMenu.Overlay
          width="large"
          align="center"
          preventOverflow={false}
          variant={{regular: 'anchored', narrow: 'fullscreen'}}
        >
          <ActionList>
            <ActionList.Item>Option 1</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
            <ActionList.Item>Option 2</ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </div>
  )
})

export const ControlledMenu = meta.story(() => {
  const [actionFired, fireAction] = React.useState('')
  const onSelect = (name: string) => fireAction(name)

  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  return (
    <>
      <h1>Controlled Menu</h1>
      <h2>External Open State: {open ? 'Open' : 'Closed'}</h2>
      <h2>Last option activated: {actionFired}</h2>
      <div>
        <Button ref={triggerRef} onClick={() => setOpen(!open)}>
          {open ? 'Close Menu' : 'Open Menu'}
        </Button>
      </div>
      <br />

      {/**
       * Even though the state is controlled externally,
       * we can pass an Anchor for the menu to "anchor to"
       */}
      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button>Anchor</ActionMenu.Button>
        <ActionMenu.Overlay
          ignoreClickRefs={[
            // Because the component is controlled from outside, but the anchor is still internal,
            // clicking the external button should not be counted as "clicking outside"
            triggerRef,
          ]}
        >
          <ActionList>
            <ActionList.Item onSelect={() => onSelect('Copy link')}>
              Copy link
              <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item onSelect={() => onSelect('Quote reply')}>
              Quote reply
              <ActionList.TrailingVisual>⌘Q</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item onSelect={() => onSelect('Edit comment')}>
              Edit comment
              <ActionList.TrailingVisual>⌘E</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Divider />
            <ActionList.Item variant="danger" onSelect={() => onSelect('Delete file')}>
              Delete file
              <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </>
  )
})

export const PreventFocusOnClose = meta.story({
  render: function PreventFocusOnCloseExample() {
    const [open, setOpen] = React.useState(false)
    const [preview, setPreview] = React.useState(false)
    const editorRef = React.useRef<HTMLInputElement>(null)
    const selectionRef = React.useRef({start: 0, end: 0})

    const onOpenChange = (nextOpen: boolean) => {
      const editor = editorRef.current
      if (nextOpen) {
        selectionRef.current = {start: editor?.selectionStart ?? 0, end: editor?.selectionEnd ?? 0}
        setOpen(true)
      } else {
        // Unmount the menu and its focus trap before restoring the editor selection.
        flushSync(() => setOpen(false))
        editor?.focus()
        editor?.setSelectionRange(selectionRef.current.start, selectionRef.current.end)
      }
    }

    return (
      <>
        <FormControl>
          <FormControl.Label>Document</FormControl.Label>
          <TextInput ref={editorRef} defaultValue="Edit this document, then change the link presentation." />
        </FormControl>
        <ActionMenu open={open} onOpenChange={onOpenChange}>
          <ActionMenu.Button key={preview ? 'preview' : 'link'}>
            {preview ? 'Preview actions' : 'Link actions'}
          </ActionMenu.Button>
          <ActionMenu.Overlay preventFocusOnClose>
            <ActionList>
              <ActionList.Item onSelect={() => setPreview(true)}>Convert to preview</ActionList.Item>
              <ActionList.Item onSelect={() => setPreview(false)}>Convert to link</ActionList.Item>
            </ActionList>
          </ActionMenu.Overlay>
        </ActionMenu>
      </>
    )
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    const editor = canvas.getByRole<HTMLInputElement>('textbox', {name: 'Document'})
    await userEvent.click(editor)
    await userEvent.keyboard('{Home}{ArrowRight}{ArrowRight}{ArrowRight}')
    const selectionStart = editor.selectionStart
    const selectionEnd = editor.selectionEnd
    const anchor = canvas.getByRole('button', {name: 'Link actions'})

    await userEvent.click(anchor)
    await userEvent.click(within(canvasElement.ownerDocument.body).getByRole('menuitem', {name: 'Convert to preview'}))

    await expect(anchor).not.toBeInTheDocument()
    await expect(canvas.getByRole('button', {name: 'Preview actions'})).not.toHaveFocus()
    await expect(editor).toHaveFocus()
    await expect(editor.selectionStart).toBe(selectionStart)
    await expect(editor.selectionEnd).toBe(selectionEnd)
  },
})

export const ShortcutMenu = meta.story(() => {
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.shiftKey && (event.key === 'c' || event.key === 'C')) {
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <h1>Shortcut Menu</h1>
      <h2>External Open State: {open ? 'Open' : 'Closed'}</h2>
      <h2>Press Shift+C to open the menu</h2>
      <br />

      {/**
       * This is used to demonstrate mouse/keyboard modality
       * and how it might affect `:focus-visible` styles in the menu.
       */}
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInput />
      </FormControl>

      {/**
       * Even though the state is controlled externally,
       * we can pass an Anchor for the menu to "anchor to"
       */}
      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button className={classes.HiddenButton}>Anchor</ActionMenu.Button>
        <ActionMenu.Overlay
          ignoreClickRefs={[
            // Because the component is controlled from outside, but the anchor is still internal,
            // clicking the external button should not be counted as "clicking outside"
            triggerRef,
          ]}
        >
          <ActionList>
            <ActionList.Item>
              Copy link
              <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item>
              Quote reply
              <ActionList.TrailingVisual>⌘Q</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item>
              Edit comment
              <ActionList.TrailingVisual>⌘E</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.LinkItem href="#">View file</ActionList.LinkItem>
            <ActionList.Divider />
            <ActionList.Item variant="danger">
              Delete file
              <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </>
  )
})

const ListItemWithContextMenu = ({children}: {children: string}) => {
  const [open, setOpen] = React.useState(false)

  const handleContextMenu: React.MouseEventHandler<HTMLElement> = event => {
    event.preventDefault()
    setOpen(true)
  }

  const triggerRef = React.useRef<HTMLButtonElement>(null)

  return (
    <li onContextMenu={handleContextMenu}>
      <ActionMenu open={open} onOpenChange={setOpen} anchorRef={triggerRef}>
        <ActionMenu.Anchor>
          <Button ref={triggerRef} variant="invisible" onClick={handleContextMenu}>
            {children}
          </Button>
        </ActionMenu.Anchor>
        <ActionMenu.Overlay>
          <ActionList>
            <ActionList.Item>
              Copy link
              <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item>
              Quote reply
              <ActionList.TrailingVisual>⌘Q</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item>
              Edit comment
              <ActionList.TrailingVisual>⌘E</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.LinkItem href="#">View file</ActionList.LinkItem>
            <ActionList.Divider />
            <ActionList.Item variant="danger">
              Delete file
              <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </li>
  )
}

export const ContextMenu = meta.story(() => {
  return (
    <>
      <div>Right click the list items below to see the context menu</div>

      <ul>
        <ListItemWithContextMenu>List item one</ListItemWithContextMenu>
        <ListItemWithContextMenu>List item two</ListItemWithContextMenu>
        <ListItemWithContextMenu>List item three</ListItemWithContextMenu>
      </ul>
    </>
  )
})

export const CustomAnchor = meta.story(() => (
  <ActionMenu>
    <ActionMenu.Anchor>
      <IconButton icon={KebabHorizontalIcon} aria-label="Open menu" />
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

export const CustomAnchorId = meta.story(() => (
  <ActionMenu>
    <ActionMenu.Anchor id="custom-anchor-id">
      <IconButton icon={KebabHorizontalIcon} aria-label="Open menu" />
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

export const MixedSelection = meta.story(() => {
  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(1)

  const options = [
    {text: 'Status', icon: IssueOpenedIcon},
    {text: 'Stage', icon: TableIcon},
    {text: 'Assignee', icon: PeopleIcon},
    {text: 'Team', icon: TypographyIcon},
    {text: 'Estimate', icon: NumberIcon},
    {text: 'Due Date', icon: CalendarIcon},
  ]

  const selectedOption = selectedIndex !== null && options[selectedIndex]

  return (
    <ActionMenu>
      <ActionMenu.Button leadingVisual={selectedOption ? selectedOption.icon : undefined}>
        {selectedOption ? `Group by ${selectedOption.text}` : 'Group items by'}
      </ActionMenu.Button>
      <ActionMenu.Overlay width="medium">
        <ActionList>
          <ActionList.Group selectionVariant="single">
            <ActionList.GroupHeading>Group by</ActionList.GroupHeading>
            {options.map((option, index) => (
              <ActionList.Item key={index} selected={index === selectedIndex} onSelect={() => setSelectedIndex(index)}>
                <ActionList.LeadingVisual>
                  <option.icon />
                </ActionList.LeadingVisual>
                {option.text}
              </ActionList.Item>
            ))}
          </ActionList.Group>
          {typeof selectedIndex === 'number' && (
            <ActionList.Group>
              <ActionList.Divider />
              <ActionList.Item onSelect={() => setSelectedIndex(null)}>
                <ActionList.LeadingVisual>
                  <XIcon />
                </ActionList.LeadingVisual>
                Clear Group by
              </ActionList.Item>
            </ActionList.Group>
          )}
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
})

export const MultipleSections = meta.story(() => {
  const items = [{name: 'Show code folding buttons'}, {name: 'Wrap lines'}, {name: 'Center content'}]

  const [selectedMilestone, setSelectedMilestone] = React.useState<(typeof items)[0] | undefined>(items[0])

  return (
    <ActionMenu open>
      <ActionMenu.Anchor>
        <IconButton icon={KebabHorizontalIcon} aria-label="Open menu" />
      </ActionMenu.Anchor>
      <ActionMenu.Overlay width="small">
        <ActionList>
          <ActionList.Group>
            <ActionList.GroupHeading>Raw file content</ActionList.GroupHeading>
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>Download</ActionList.Item>
            <ActionList.Divider />
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>Jump to line</ActionList.Item>
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>Find in file</ActionList.Item>
            <ActionList.Divider />
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>Copy path</ActionList.Item>
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>Copy permalink</ActionList.Item>
          </ActionList.Group>
          <ActionList.Divider />
          <ActionList.Group selectionVariant="multiple">
            <ActionList.GroupHeading>View options</ActionList.GroupHeading>
            {items.map((item, index) => (
              <ActionList.Item
                key={index}
                selected={item.name === selectedMilestone?.name}
                onSelect={() => setSelectedMilestone(item)}
              >
                {item.name}
              </ActionList.Item>
            ))}
          </ActionList.Group>
          <ActionList.Divider />
          <ActionList.Group>
            <ActionList.GroupHeading>View options</ActionList.GroupHeading>
            <ActionList.Item onSelect={() => alert('Delete file')} variant="danger">
              Delete file
            </ActionList.Item>
          </ActionList.Group>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
})

export const DelayedMenuClose = meta.story(() => {
  const [open, setOpen] = React.useState(false)
  const [copyLinkSuccess, setCopyLinkSuccess] = React.useState(false)
  const onSelect = (event: React.MouseEvent | React.KeyboardEvent) => {
    event.preventDefault()

    setCopyLinkSuccess(true)
    setTimeout(() => {
      setOpen(false)
      setCopyLinkSuccess(false)
    }, 700)
  }

  return (
    <>
      <h1>Delayed Menu Close</h1>

      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button>Anchor</ActionMenu.Button>
        <ActionMenu.Overlay>
          <ActionList>
            <ActionList.Item onSelect={onSelect}>
              <ActionList.LeadingVisual>{copyLinkSuccess ? <CheckIcon /> : <CopyIcon />}</ActionList.LeadingVisual>
              {copyLinkSuccess ? 'Copied!' : 'Copy link'}
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </>
  )
})

export const OnRightSide = meta.story(() => (
  <ActionMenu>
    <ActionMenu.Button>Open menu</ActionMenu.Button>
    <ActionMenu.Overlay width="medium" side="outside-right">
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

export const SettingMaxHeight = meta.story(() => {
  return (
    <ActionMenu>
      <ActionMenu.Button>Open menu</ActionMenu.Button>
      <ActionMenu.Overlay width="auto" maxHeight="large" overflow="auto">
        <ActionList>
          {Array.from({length: 100}, (_, i) => (
            <ActionList.Item key={`item-${i}`} onSelect={() => alert(`Item ${i + 1} clicked`)}>
              Item {i + 1}
            </ActionList.Item>
          ))}
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
})

export const OnlyInactiveItems = meta.story(() => (
  <ActionMenu>
    <ActionMenu.Button inactive>Open menu</ActionMenu.Button>
    <ActionMenu.Overlay width="auto">
      <ActionList>
        <ActionList.Item onSelect={() => alert('Workflows clicked')} inactiveText="Unavailable due to an outage">
          Workflows
          <ActionList.LeadingVisual>
            <WorkflowIcon />
          </ActionList.LeadingVisual>
        </ActionList.Item>
        <ActionList.Item onSelect={() => alert('Archived items clicked')} inactiveText="Unavailable due to an outage">
          Archived items
          <ActionList.LeadingVisual>
            <ArchiveIcon />
          </ActionList.LeadingVisual>
        </ActionList.Item>
        <ActionList.LinkItem href="/" inactiveText="Unavailable due to an outage">
          Settings
          <ActionList.LeadingVisual>
            <GearIcon />
          </ActionList.LeadingVisual>
        </ActionList.LinkItem>
        <ActionList.Item onSelect={() => alert('Make a copy clicked')} inactiveText="Unavailable due to an outage">
          Make a copy
          <ActionList.LeadingVisual>
            <CopyIcon />
          </ActionList.LeadingVisual>
        </ActionList.Item>
        <ActionList.Divider />
        <ActionList.Group>
          <ActionList.GroupHeading>Github projects</ActionList.GroupHeading>
          <ActionList.LinkItem href="/" inactiveText="Unavailable due to an outage">
            What&apos;s new
            <ActionList.LeadingVisual>
              <RocketIcon />
            </ActionList.LeadingVisual>
          </ActionList.LinkItem>
          <ActionList.LinkItem href="/" inactiveText="Unavailable due to an outage">
            Give feedback
            <ActionList.LeadingVisual>
              <CommentIcon />
            </ActionList.LeadingVisual>
          </ActionList.LinkItem>
          <ActionList.LinkItem href="/" inactiveText="Unavailable due to an outage">
            GitHub Docs
            <ActionList.LeadingVisual>
              <BookIcon />
            </ActionList.LeadingVisual>
          </ActionList.LinkItem>
        </ActionList.Group>
      </ActionList>
    </ActionMenu.Overlay>
  </ActionMenu>
))

export const DynamicAnchorSides = meta.story(() => {
  const [currentSide, setCurrentSide] = React.useState<AnchorSide>('outside-bottom')
  const [updatedSide, setUpdatedSide] = React.useState<AnchorPosition>()

  return (
    <>
      <div className={classes.CustomPositionMiddle}>
        <ActionMenu>
          <ActionMenu.Button>Open menu</ActionMenu.Button>
          <ActionMenu.Overlay
            width="auto"
            maxHeight="large"
            side={currentSide}
            onPositionChange={({position}) => {
              setUpdatedSide(position)
            }}
          >
            <ActionList>
              <ActionList.Group>
                <ActionList.GroupHeading>
                  Inside {updatedSide?.anchorSide.includes('inside') ? '(current)' : null}
                </ActionList.GroupHeading>
                <ActionList.Item onSelect={() => setCurrentSide('inside-top')}>Inside-top</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('inside-bottom')}>Inside-bottom</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('inside-left')}>Inside-left</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('inside-right')}>Inside-right</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('inside-center')}>Inside-center</ActionList.Item>
              </ActionList.Group>
              <ActionList.Group>
                <ActionList.GroupHeading>
                  Outside {updatedSide?.anchorSide.includes('outside') ? '(current)' : null}
                </ActionList.GroupHeading>
                <ActionList.Item onSelect={() => setCurrentSide('outside-top')}>Outside-top</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('outside-bottom')}>Outside-bottom</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('outside-left')}>Outside-left</ActionList.Item>
                <ActionList.Item onSelect={() => setCurrentSide('outside-right')}>Outside-right</ActionList.Item>
              </ActionList.Group>
            </ActionList>
          </ActionMenu.Overlay>
        </ActionMenu>

        <span>Current Overlay Side: {currentSide}</span>
      </div>
    </>
  )
})

export const InsideDialog = meta.story(() => {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const onDialogClose = useCallback(() => setIsDialogOpen(false), [])
  const openDialog = useCallback(() => setIsDialogOpen(true), [])

  // Create scrollable content with multiple paragraphs
  const scrollableContent = Array.from({length: 50}, (_, index) => (
    <Text key={index} as="p" style={{marginBottom: '12px'}}>
      This is paragraph {index + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
      incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris
      nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum
      dolore eu fugiat nulla pariatur.
    </Text>
  ))

  return (
    <div style={{padding: '20px'}}>
      {/* Main scrollable content */}
      <div>
        <Text as="h1" style={{marginBottom: '16px'}}>
          Main Page Content
        </Text>

        <Button onClick={openDialog} style={{margin: '16px 0'}}>
          Open Dialog with ActionMenu
        </Button>

        {/* Show more content after the button to make it scrollable */}
        {scrollableContent}
      </div>

      {/* Dialog containing ActionMenu */}
      {isDialogOpen && (
        <Dialog title="Dialog with ActionMenu" onClose={onDialogClose} width="medium">
          <Text as="p" style={{marginBottom: '12px'}}>
            This dialog contains an ActionMenu. The main page content behind is long enough to be scrollable.
          </Text>

          <Text as="h3" style={{marginBottom: '8px', fontWeight: '600'}}>
            Document Settings
          </Text>

          <Text as="p" style={{marginBottom: '16px', color: '#656d76'}}>
            Configure the document properties and sharing settings. These options allow you to control how the document
            is displayed and who has access to it.
          </Text>

          <ActionMenu>
            <ActionMenu.Button>Actions</ActionMenu.Button>
            <ActionMenu.Overlay width="medium">
              <ActionList>
                <ActionList.Item onSelect={() => alert('Save clicked')}>
                  Save
                  <ActionList.TrailingVisual>⌘S</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Save as clicked')}>
                  Save as...
                  <ActionList.TrailingVisual>⌘⇧S</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Export clicked')}>
                  Export
                  <ActionList.TrailingVisual>⌘E</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Print clicked')}>
                  Print
                  <ActionList.TrailingVisual>⌘P</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Divider />
                <ActionList.Item onSelect={() => alert('Copy clicked')}>
                  Copy
                  <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Paste clicked')}>
                  Paste
                  <ActionList.TrailingVisual>⌘V</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Duplicate clicked')}>
                  Duplicate
                  <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Divider />
                <ActionList.Item onSelect={() => alert('Share clicked')}>
                  Share
                  <ActionList.TrailingVisual>⌘⇧U</ActionList.TrailingVisual>
                </ActionList.Item>
                <ActionList.Item onSelect={() => alert('Share via email clicked')}>Share via email</ActionList.Item>
                <ActionList.Item onSelect={() => alert('Share via link clicked')}>Share via link</ActionList.Item>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>

          <Text as="p" style={{marginTop: '12px'}}>
            You can interact with the ActionMenu above while the main page content remains scrollable in the background.
          </Text>
        </Dialog>
      )}
    </div>
  )
})

export const CenteredOnPage = meta.story(() => {
  const [open, setOpen] = React.useState(false)

  return (
    <div className={classes.CustomPositionMiddle}>
      <ActionMenu open={open} onOpenChange={setOpen}>
        <ActionMenu.Button>Open menu</ActionMenu.Button>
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
    </div>
  )
})

export const TwoActionMenus = meta.story(() => {
  return (
    <div style={{display: 'flex', gap: '1rem', padding: '1rem'}}>
      <ActionMenu>
        <ActionMenu.Button className="Testing">First menu</ActionMenu.Button>
        <ActionMenu.Overlay width="medium">
          <ActionList>
            <ActionList.Item onSelect={() => alert('Copy clicked')}>
              <ActionList.LeadingVisual>
                <CopyIcon />
              </ActionList.LeadingVisual>
              Copy
              <ActionList.TrailingVisual>⌘C</ActionList.TrailingVisual>
            </ActionList.Item>
            <ActionList.Item onSelect={() => alert('Archive clicked')}>
              <ActionList.LeadingVisual>
                <ArchiveIcon />
              </ActionList.LeadingVisual>
              Archive
            </ActionList.Item>
            <ActionList.Divider />
            <ActionList.Item variant="danger" onSelect={() => alert('Delete clicked')}>
              Delete
              <ActionList.TrailingVisual>⌘D</ActionList.TrailingVisual>
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>

      <ActionMenu>
        <ActionMenu.Button leadingVisual={GearIcon}>Second menu</ActionMenu.Button>
        <ActionMenu.Overlay width="medium">
          <ActionList>
            <ActionList.Item onSelect={() => alert('Settings clicked')}>
              <ActionList.LeadingVisual>
                <GearIcon />
              </ActionList.LeadingVisual>
              Settings
            </ActionList.Item>
            <ActionList.Item onSelect={() => alert('Workflows clicked')}>
              <ActionList.LeadingVisual>
                <WorkflowIcon />
              </ActionList.LeadingVisual>
              Workflows
            </ActionList.Item>
            <ActionList.Divider />
            <ActionList.LinkItem href="#">
              <ActionList.LeadingVisual>
                <BookIcon />
              </ActionList.LeadingVisual>
              Documentation
            </ActionList.LinkItem>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </div>
  )
})
