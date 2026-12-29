import preview from '../../.storybook/preview'
import React, {useState, useRef, useCallback} from 'react'
import type {Args} from '@storybook/react-vite'
import {TriangleDownIcon, PlusIcon, IssueDraftIcon, XIcon} from '@primer/octicons-react'
import Overlay from '.'
import ButtonGroup from '../ButtonGroup'
import {Button, IconButton} from '../Button'
import Text from '../Text'
import Checkbox from '../Checkbox'
import CheckboxGroup from '../CheckboxGroup'
import FormControl from '../FormControl'
import TextInput from '../TextInput'
import Link from '../Link'
import Label from '../Label'
import {ActionList} from '../ActionList'
import {ActionMenu} from '../ActionMenu'
import {useFocusTrap} from '../hooks/useFocusTrap'
import Textarea from '../Textarea'
import {Tooltip} from '../TooltipV2'
import classes from './Overlay.features.stories.module.css'

type OverlayStoryArgs = Args

const meta = preview.type<{args: Args}>().meta({
  title: 'Private/Components/Overlay/Features',
  component: Overlay,
  args: {
    anchorSide: 'inside-top',
    role: 'dialog',
    open: false,
    onClickOutside: () => {},
    onEscape: () => {},
    returnFocusRef: {current: null},
  },
  argTypes: {
    anchorSide: {
      control: {
        type: 'radio',
      },
      options: [
        'inside-top',
        'inside-bottom',
        'inside-left',
        'inside-right',
        'inside-center',
        'outside-top',
        'outside-bottom',
        'outside-left',
        'outside-right',
      ],
    },
    role: {
      type: 'string',
    },
    open: {
      control: false,
      visible: false,
    },
  },
})

export const DropdownOverlay = meta.story({
  args: {},
  render: ({anchorSide, open}: OverlayStoryArgs) => {
    const [isOpen, setIsOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)

    return (
      <>
        <Button ref={buttonRef} style={{position: 'relative'}} onClick={() => setIsOpen(!isOpen)}>
          open overlay
        </Button>
        {isOpen || open ? (
          <Overlay
            returnFocusRef={buttonRef}
            height="auto"
            width="small"
            ignoreClickRefs={[buttonRef]}
            onEscape={() => setIsOpen(false)}
            onClickOutside={() => setIsOpen(false)}
            anchorSide={anchorSide}
            role="none"
          >
            <ActionList role="menu">
              <ActionList.Item role="menuitem">Copy link</ActionList.Item>
              <ActionList.Item role="menuitem">Quote reply</ActionList.Item>
              <ActionList.Item role="menuitem">Reference in new issue</ActionList.Item>
              <ActionList.Item role="menuitem">Edit</ActionList.Item>
              <ActionList.Divider />
              <ActionList.Item variant="danger" role="menuitem">
                Delete
              </ActionList.Item>
            </ActionList>
          </Overlay>
        ) : null}
      </>
    )
  },
})

export const DialogOverlay = meta.story({
  args: {},
  render: ({anchorSide, role, open}: OverlayStoryArgs) => {
    const [isOpen, setIsOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const confirmButtonRef = useRef<HTMLButtonElement>(null)
    const anchorRef = useRef<HTMLDivElement>(null)
    const closeOverlay = () => setIsOpen(false)
    useFocusTrap({containerRef, disabled: !isOpen, initialFocusRef: confirmButtonRef, returnFocusRef: buttonRef})

    return (
      <div ref={anchorRef}>
        <Button ref={buttonRef} onClick={() => setIsOpen(!isOpen)}>
          open overlay
        </Button>
        {isOpen || open ? (
          <Overlay
            initialFocusRef={confirmButtonRef}
            returnFocusRef={buttonRef}
            ignoreClickRefs={[buttonRef]}
            onEscape={closeOverlay}
            onClickOutside={closeOverlay}
            width="small"
            anchorSide={anchorSide}
            role={role}
            aria-modal={role === 'dialog' ? 'true' : undefined}
            aria-label={role === 'dialog' ? 'Confirmation screen' : undefined}
            ref={containerRef}
          >
            <div className={classes.DialogContent}>
              <Text>Are you sure?</Text>
              <Button variant="danger" onClick={closeOverlay}>
                Cancel
              </Button>
              <Button onClick={closeOverlay} ref={confirmButtonRef}>
                Confirm
              </Button>
            </div>
          </Overlay>
        ) : null}
      </div>
    )
  },
})

export const OverlayOnTopOfOverlay = meta.story({
  args: {},
  render: ({anchorSide, role, open}: OverlayStoryArgs) => {
    const [isOpen, setIsOpen] = useState(false)
    const [isSecondaryOpen, setIsSecondaryOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const secondaryButtonRef = useRef<HTMLButtonElement>(null)
    const confirmButtonRef = useRef<HTMLButtonElement>(null)
    const anchorRef = useRef<HTMLDivElement>(null)
    const closeOverlay = () => setIsOpen(false) // intentionally not memoized
    const closeSecondaryOverlay = useCallback(() => setIsSecondaryOpen(false), [setIsSecondaryOpen])
    const items = ['🔵 Cyan', '🔴 Magenta', '🟡 Yellow']
    const [selectedItem, setSelectedItem] = React.useState(items[0])

    const primaryContainer = useRef<HTMLDivElement>(null)
    const secondaryContainer = useRef<HTMLDivElement>(null)

    useFocusTrap({
      containerRef: !isSecondaryOpen ? primaryContainer : secondaryContainer,
      disabled: !isOpen,
    })

    return (
      <div className={classes.FullscreenAnchor} ref={anchorRef}>
        <input placeholder="Input for focus testing" />
        <br />
        <Button ref={buttonRef} onClick={() => setIsOpen(!isOpen)}>
          open overlay
        </Button>
        {isOpen || open ? (
          <Overlay
            initialFocusRef={confirmButtonRef}
            returnFocusRef={buttonRef}
            onEscape={closeOverlay}
            onClickOutside={closeOverlay}
            width="small"
            anchorSide={anchorSide}
            role={role}
            aria-modal={role === 'dialog' ? 'true' : undefined}
            aria-label={role === 'dialog' ? 'Open overlay' : undefined}
            ref={primaryContainer}
            preventOverflow={false}
          >
            <Button ref={secondaryButtonRef} onClick={() => setIsSecondaryOpen(!isSecondaryOpen)}>
              open overlay
            </Button>
            {isSecondaryOpen ? (
              <Overlay
                initialFocusRef={confirmButtonRef}
                returnFocusRef={secondaryButtonRef}
                onEscape={closeSecondaryOverlay}
                onClickOutside={closeSecondaryOverlay}
                width="small"
                style={{top: '40px'}}
                anchorSide={anchorSide}
                role={role}
                aria-modal={role === 'dialog' ? 'true' : undefined}
                aria-label={role === 'dialog' ? 'Options' : undefined}
                ref={secondaryContainer}
                preventOverflow={false}
              >
                <div className={classes.SelectOptionsContent}>
                  <Text>Select an option!</Text>
                  <ActionMenu>
                    <ActionMenu.Button>{selectedItem}</ActionMenu.Button>
                    <ActionMenu.Overlay>
                      <ActionList selectionVariant="single">
                        {items.map(item => (
                          <ActionList.Item
                            key={item}
                            selected={item === selectedItem}
                            onSelect={() => setSelectedItem(item)}
                          >
                            {item}
                          </ActionList.Item>
                        ))}
                      </ActionList>
                    </ActionMenu.Overlay>
                  </ActionMenu>
                </div>
              </Overlay>
            ) : null}
          </Overlay>
        ) : null}
      </div>
    )
  },
})

export const MemexNestedOverlays = meta.story({
  args: {},
  render: ({role, open}: OverlayStoryArgs) => {
    const [overlayOpen, setOverlayOpen] = React.useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    const durations = ['days', 'weeks']
    const [duration, setDuration] = React.useState(durations[0])
    useFocusTrap({containerRef, disabled: !overlayOpen, returnFocusRef: buttonRef})

    return (
      <div>
        <ButtonGroup>
          <Button>Add iteration</Button>
          <IconButton
            aria-label="Add custom iteration"
            ref={buttonRef}
            onClick={() => setOverlayOpen(!overlayOpen)}
            icon={TriangleDownIcon}
          />
        </ButtonGroup>
        {(overlayOpen || open) && (
          <Overlay
            width="auto"
            onEscape={() => setOverlayOpen(false)}
            onClickOutside={() => setOverlayOpen(false)}
            returnFocusRef={buttonRef}
            ignoreClickRefs={[buttonRef]}
            top={60}
            left={16}
            role={role}
            aria-modal={role === 'dialog' ? 'true' : undefined}
            aria-label={role === 'dialog' ? 'Add iteration' : undefined}
            ref={containerRef}
            preventOverflow={false}
          >
            <form
              onSubmit={() => setOverlayOpen(false)}
              className={classes.FormContainer}
              aria-label="Set Duration Form"
            >
              <div className={classes.FormRow}>
                <Text className={classes.MediumTextMuted}>Duration:</Text>
                <TextInput defaultValue={2} aria-label="Duration" />
                <ActionMenu>
                  <ActionMenu.Button style={{width: 200}} aria-label="Change duration unit">
                    {duration}
                  </ActionMenu.Button>
                  <ActionMenu.Overlay>
                    <ActionList selectionVariant="single">
                      {durations.map(item => (
                        <ActionList.Item key={item} selected={item === duration} onSelect={() => setDuration(item)}>
                          {item}
                        </ActionList.Item>
                      ))}
                    </ActionList>
                  </ActionMenu.Overlay>
                </ActionMenu>
              </div>
              <ActionList.Divider />
              <div className={classes.FormActions}>
                <Button>Cancel</Button>
                <Button variant="primary">Add</Button>
              </div>
            </form>
          </Overlay>
        )}
      </div>
    )
  },
})

export const NestedOverlays = meta.story({
  args: {},
  render: ({role, open}: OverlayStoryArgs) => {
    const [listOverlayOpen, setListOverlayOpen] = React.useState(false)
    const [createListOverlayOpen, setCreateListOverlayOpen] = React.useState(false)

    const buttonRef = useRef<HTMLButtonElement>(null)
    const secondaryButtonRef = useRef<HTMLButtonElement>(null)
    const primaryContainer = useRef<HTMLDivElement>(null)
    const secondaryContainer = useRef<HTMLDivElement>(null)

    useFocusTrap({
      containerRef: !createListOverlayOpen ? primaryContainer : secondaryContainer,
      disabled: !listOverlayOpen,
    })

    React.useEffect(() => {
      // eslint-disable-next-line no-console
      const handler = (event: KeyboardEvent) => console.log('global handler:', event.key)
      document.addEventListener('keydown', handler)
      return () => document.removeEventListener('keydown', handler)
    }, [])

    return (
      <div>
        <TextInput placeholder="Input for focus testing" />
        <div>
          primary overlay open: {String(listOverlayOpen)}, secondary overlay open: {String(createListOverlayOpen)}
        </div>
        <ButtonGroup>
          <Button>Star</Button>
          <IconButton
            aria-label="Add this repository to a list"
            ref={buttonRef}
            onClick={() => setListOverlayOpen(!listOverlayOpen)}
            icon={TriangleDownIcon}
          />
        </ButtonGroup>
        {(listOverlayOpen || open) && (
          <Overlay
            width="medium"
            onEscape={() => setListOverlayOpen(false)}
            onClickOutside={() => setListOverlayOpen(false)}
            returnFocusRef={buttonRef}
            ignoreClickRefs={[buttonRef]}
            top={100}
            left={16}
            preventOverflow={false}
            ref={primaryContainer}
            role={role}
            aria-modal={role === 'dialog' ? 'true' : undefined}
            aria-label={role === 'dialog' ? 'Sample list' : undefined}
          >
            <div className={classes.NestedOverlayContent}>
              <div className={classes.CheckboxContainer}>
                <CheckboxGroup>
                  <CheckboxGroup.Label>Add to list</CheckboxGroup.Label>
                  <FormControl>
                    <FormControl.Label>My stack</FormControl.Label>
                    <FormControl.Caption id="custom-checkbox-one-caption">Personal repositories</FormControl.Caption>
                    <Checkbox value="my-stack" />
                  </FormControl>
                  <FormControl>
                    <FormControl.Label>Want to try</FormControl.Label>
                    <FormControl.Caption id="custom-checkbox-one-caption">Testing new libraries</FormControl.Caption>
                    <Checkbox value="wanna-try" />
                  </FormControl>
                </CheckboxGroup>
              </div>
              <ActionList.Divider />
              <Tooltip text="Allows you to add more lists">
                <Button
                  variant="invisible"
                  ref={secondaryButtonRef}
                  style={{
                    paddingLeft: '8px',
                    paddingRight: '8px',
                    marginLeft: '8px',
                    marginRight: '8px',
                    display: 'flex',
                  }}
                  leadingVisual={PlusIcon}
                  onClick={() => setCreateListOverlayOpen(!createListOverlayOpen)}
                >
                  Create list
                </Button>
              </Tooltip>
            </div>
            {createListOverlayOpen && (
              <Overlay
                width="medium"
                onEscape={() => setCreateListOverlayOpen(false)}
                onClickOutside={() => setCreateListOverlayOpen(false)}
                returnFocusRef={secondaryButtonRef}
                ignoreClickRefs={[secondaryButtonRef]}
                top={120}
                left={64}
                role={role}
                aria-modal={role === 'dialog' ? 'true' : undefined}
                aria-label={role === 'dialog' ? 'Create a list' : undefined}
                ref={secondaryContainer}
              >
                <form className={classes.CreateFormContent} aria-label="Set Duration Form">
                  <Text className={classes.MediumTextWithMargin}>
                    Create a list to organize your starred repositories.
                  </Text>
                  <TextInput placeholder="Name this list" className={classes.TextInputWithMargin} />
                  <Textarea placeholder="Write a description" rows={3} className={classes.TextInputWithMargin} />

                  <Button variant="primary" onClick={() => setCreateListOverlayOpen(!createListOverlayOpen)}>
                    Create
                  </Button>
                </form>
              </Overlay>
            )}
          </Overlay>
        )}
      </div>
    )
  },
})

export const MemexIssueOverlay = meta.story({
  args: {},
  render: ({role, open}: OverlayStoryArgs) => {
    const [overlayOpen, setOverlayOpen] = React.useState(false)
    const linkRef = useRef<HTMLAnchorElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    const [title, setTitle] = React.useState('Implement draft issue editor')
    const [editing, setEditing] = React.useState(false)

    React.useEffect(() => {
      // If we just started editing, focus the newly rendered input
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (editing) inputRef.current?.focus()
    }, [editing])

    useFocusTrap({containerRef, disabled: !overlayOpen, initialFocusRef: buttonRef, returnFocusRef: linkRef})

    return (
      <>
        <Link
          href="#"
          muted
          ref={linkRef}
          onClick={event => {
            event.preventDefault()
            setOverlayOpen(true)
          }}
          className={classes.IssueLink}
        >
          <IssueDraftIcon /> {title}
        </Link>
        {(overlayOpen || open) && (
          <Overlay
            height="auto"
            width="auto"
            onEscape={() => setOverlayOpen(false)}
            onClickOutside={() => setOverlayOpen(false)}
            returnFocusRef={linkRef}
            top={0}
            left="calc(100vw - 350px)"
            role={role}
            aria-modal={role === 'dialog' ? 'true' : undefined}
            aria-label={role === 'dialog' ? 'Draft issue editor' : undefined}
            ref={containerRef}
          >
            <div className={classes.IssueEditorContainer}>
              <div className={classes.IssueHeader}>
                <Label size="large">
                  <IssueDraftIcon /> Draft
                </Label>
                <Text className={classes.MediumText}>opened 2 days ago,</Text>
                <Text className={classes.MediumText}>showing {editing ? 'input' : 'button'}</Text>
              </div>
              {editing ? (
                <TextInput
                  defaultValue={title}
                  onBlur={(event: React.FocusEvent<HTMLInputElement>) => {
                    setEditing(false)
                    setTitle(event.target.value)
                  }}
                  onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                    if (event.key === 'Enter') {
                      setEditing(false)
                      setTitle((event.target as HTMLInputElement).value)
                    } else if (event.key === 'Escape') {
                      setEditing(false)
                      setTitle(title)
                      event.preventDefault() // prevent Overlay from closing, this is what we recommend
                      // event.stopPropagation() // this also works and feels nicer to use
                    }
                  }}
                  ref={inputRef}
                  className={classes.IssueTitleInput}
                />
              ) : (
                <Button
                  variant="invisible"
                  ref={buttonRef}
                  onClick={() => setEditing(true)}
                  aria-label="Change issue title"
                  style={{
                    width: '100%',
                    fontSize: 'var(--text-title-size-medium)',
                    color: 'var(--fgColor-default)',
                    padding: '8px',
                    textAlign: 'left',
                    borderRadius: 'var(--borderRadius-medium)',
                  }}
                >
                  {title}
                </Button>
              )}
            </div>
          </Overlay>
        )}
      </>
    )
  },
})

export const PositionedOverlays = meta.story({
  args: {},
  render: ({right, role, open}: OverlayStoryArgs) => {
    const [isOpen, setIsOpen] = useState(false)
    const [direction, setDirection] = useState<'left' | 'right'>(right ? 'right' : 'left')
    const buttonRef = useRef<HTMLButtonElement>(null)
    const confirmButtonRef = useRef<HTMLButtonElement>(null)
    const anchorRef = useRef<HTMLDivElement>(null)
    const closeOverlay = () => setIsOpen(false)

    const containerRef = useRef<HTMLDivElement>(null)

    useFocusTrap({
      containerRef,
      disabled: !isOpen,
    })

    return (
      <div ref={anchorRef}>
        <Button
          ref={buttonRef}
          onClick={() => {
            setIsOpen(!isOpen)
            setDirection('left')
          }}
        >
          Open left overlay
        </Button>
        <Button
          ref={buttonRef}
          onClick={() => {
            setIsOpen(!isOpen)
            setDirection('right')
          }}
          style={{
            marginTop: '8px',
          }}
        >
          Open right overlay
        </Button>
        {isOpen || open ? (
          direction === 'left' ? (
            <Overlay
              initialFocusRef={confirmButtonRef}
              returnFocusRef={buttonRef}
              ignoreClickRefs={[buttonRef]}
              onEscape={closeOverlay}
              onClickOutside={closeOverlay}
              width="auto"
              anchorSide="inside-right"
              role={role}
              aria-modal={role === 'dialog' ? 'true' : undefined}
              aria-label={role === 'dialog' ? 'Left aligned overlay' : undefined}
              ref={containerRef}
            >
              <div className={classes.ResponsiveWidthContainer}>
                <div className={classes.OverlayFullHeight}>
                  <IconButton
                    aria-label="Close"
                    onClick={closeOverlay}
                    icon={XIcon}
                    variant="invisible"
                    className={classes.CloseButtonLeft}
                  />
                  <Text>Look! left aligned</Text>
                </div>
              </div>
            </Overlay>
          ) : (
            <Overlay
              initialFocusRef={confirmButtonRef}
              returnFocusRef={buttonRef}
              ignoreClickRefs={[buttonRef]}
              onEscape={closeOverlay}
              onClickOutside={closeOverlay}
              width="auto"
              anchorSide={'inside-left'}
              right={0}
              position="fixed"
              role={role}
              aria-modal={role === 'dialog' ? 'true' : undefined}
              aria-label={role === 'dialog' ? 'Right aligned overlay' : undefined}
              ref={containerRef}
            >
              <div className={classes.ResponsiveWidthContainer}>
                <div className={classes.OverlayFullHeight}>
                  <IconButton
                    aria-label="Close"
                    onClick={closeOverlay}
                    icon={XIcon}
                    variant="invisible"
                    className={classes.CloseButtonRight}
                  />
                  <Text>Look! right aligned</Text>
                </div>
              </div>
            </Overlay>
          )
        ) : null}
      </div>
    )
  },
})

export const SettingMaxHeight = meta.story({
  args: {},
  render: ({open}: OverlayStoryArgs) => {
    const [isOpen, setIsOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const closeButtonRef = useRef<HTMLButtonElement>(null)
    const closeOverlay = () => setIsOpen(false)
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({
      containerRef,
      disabled: !isOpen && !open,
    })

    return (
      <div>
        <Button
          ref={buttonRef}
          onClick={() => {
            setIsOpen(!isOpen)
          }}
        >
          Open overlay with max height
        </Button>
        {isOpen || open ? (
          <Overlay
            initialFocusRef={closeButtonRef}
            returnFocusRef={buttonRef}
            ignoreClickRefs={[buttonRef]}
            onEscape={closeOverlay}
            onClickOutside={closeOverlay}
            width="medium"
            maxHeight="large"
            overflow="auto"
            role="dialog"
            aria-modal="true"
            aria-label="Overlay with max height example"
            ref={containerRef}
          >
            <div className={classes.ScrollableContent}>
              <IconButton
                ref={closeButtonRef}
                aria-label="Close"
                onClick={closeOverlay}
                icon={XIcon}
                variant="invisible"
                className={classes.CloseButtonOverlay}
              />
              <Text as="h2">Scrollable Content</Text>
              <Text as="p">
                This overlay demonstrates the maxHeight property. The content below will be scrollable when it exceeds
                the maximum height defined by the small size token, up to the available viewport height.
              </Text>
              {Array.from({length: 50}, (_, i) => (
                <Text key={`item-${i}`} as="p">
                  Content item {i + 1}: Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
                  incididunt ut labore et dolore magna aliqua.
                </Text>
              ))}
            </div>
          </Overlay>
        ) : null}
      </div>
    )
  },
})
