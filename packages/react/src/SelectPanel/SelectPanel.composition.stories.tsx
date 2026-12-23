import {InfoIcon, TagIcon, TrashIcon, TriangleDownIcon} from '@primer/octicons-react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fn, userEvent, waitFor, within} from 'storybook/test'
import {FeatureFlags} from '../FeatureFlags'
import {useRef, useState, type RefObject} from 'react'
import {ActionList} from '../ActionList'
import {Button} from '../Button'
import {Dialog} from '../Dialog/Dialog'
import {useOnOutsideClick} from '../hooks/useOnOutsideClick'
import {useId} from '../hooks/useId'
import FormControl from '../FormControl'
import {SelectPanel, type SelectPanelValue} from '../SelectPanel'
import {asSlot} from '../utils/as-slot'
import classes from './SelectPanel.composition.stories.module.css'

const meta = {
  title: 'Components/SelectPanel/Composition',
  component: SelectPanel.Root,
} satisfies Meta<typeof SelectPanel.Root>

export default meta

type Story = StoryObj<typeof SelectPanel.Root>

interface LabelOption {
  id: SelectPanelValue
  name: string
  description: string
  disabled?: boolean
}

const items: LabelOption[] = [
  {id: 'bug', name: 'Bug', description: 'Something is not working'},
  {id: 'enhancement', name: 'Enhancement', description: 'A new feature or request'},
  {id: 'design', name: 'Design', description: 'Interface and interaction design'},
  {id: 'accessibility', name: 'Accessibility', description: 'Usable by everyone'},
  {
    id: 'archived',
    name: 'Archived',
    description: 'This label is no longer available',
    disabled: true,
  },
]

const groups = [
  {label: 'Issue type', items: items.slice(0, 2)},
  {label: 'Area', items: items.slice(2)},
]

function filterItems(options: LabelOption[], filter: string) {
  const query = filter.trim().toLowerCase()
  return options.filter(item => `${item.name} ${item.description}`.toLowerCase().includes(query))
}

function selectionLabel(selected: SelectPanelValue[]) {
  return (
    items
      .filter(item => selected.includes(item.id))
      .map(item => item.name)
      .join(', ') || 'None'
  )
}

function LabelItem({option}: {option: LabelOption}) {
  return (
    <SelectPanel.Item value={option.id} disabled={option.disabled}>
      {/* eslint-disable-next-line primer-react/direct-slot-children -- SelectPanel.Item delegates these slots to ActionList.Item. */}
      <ActionList.LeadingVisual>
        <TagIcon />
      </ActionList.LeadingVisual>
      {option.name}
      {/* eslint-disable-next-line primer-react/direct-slot-children -- SelectPanel.Item delegates these slots to ActionList.Item. */}
      <ActionList.Description variant="block">{option.description}</ActionList.Description>
    </SelectPanel.Item>
  )
}

function NoResults() {
  return (
    <FeatureFlags flags={{primer_react_select_panel_composable_adapter: true}}>
      <SelectPanel.Message variant="empty" title="No matching labels" size="inline">
        Try searching for a different name or description.
      </SelectPanel.Message>
    </FeatureFlags>
  )
}

function CustomLayoutExample({
  transactional = false,
  focusStrategy,
}: {
  transactional?: boolean
  focusStrategy?: React.ComponentProps<typeof SelectPanel.Root>['focusStrategy']
}) {
  const [open, setOpen] = useState(false)
  const [committed, setCommitted] = useState<SelectPanelValue[]>(['bug'])
  const [draft, setDraft] = useState<SelectPanelValue[]>(['bug'])
  const [filter, setFilter] = useState('')
  const filteredGroups = groups
    .map(group => ({...group, items: filterItems(group.items, filter)}))
    .filter(group => group.items.length > 0)
  const resultCount = filteredGroups.reduce((count, group) => count + group.items.length, 0)

  return (
    <div className={classes.Story}>
      <SelectPanel.Root
        focusStrategy={focusStrategy}
        open={open}
        onOpenChange={nextOpen => {
          if (nextOpen) {
            setDraft([...committed])
            setFilter('')
          }
          setOpen(nextOpen)
        }}
        selectionMode="multiple"
        selected={draft}
        onSelectedChange={setDraft}
        onSubmit={values => setCommitted([...values])}
        onCancel={() => setDraft([...committed])}
        onDismiss={() => {
          if (transactional) setDraft([...committed])
          else setCommitted([...draft])
        }}
        filterValue={filter}
        onFilterChange={setFilter}
      >
        <SelectPanel.Trigger render={props => <Button {...props} trailingAction={TriangleDownIcon} />}>
          Labels ({committed.length})
        </SelectPanel.Trigger>
        <SelectPanel.Overlay>
          <SelectPanel.Content>
            <SelectPanel.Form className={classes.Form}>
              <SelectPanel.Header>
                <div>
                  <SelectPanel.Title>Choose labels</SelectPanel.Title>
                  <SelectPanel.Description>
                    {transactional
                      ? 'Changes are only applied when you save.'
                      : 'Changes are applied when you close the picker.'}
                  </SelectPanel.Description>
                </div>
              </SelectPanel.Header>
              <SelectPanel.SearchInput aria-label="Filter labels by name or description" placeholder="Find a label" />
              <SelectPanel.List aria-label="Available labels">
                {filteredGroups.map(group => (
                  <SelectPanel.Group key={group.label} label={group.label}>
                    {group.items.map(item => (
                      <LabelItem key={item.id} option={item} />
                    ))}
                  </SelectPanel.Group>
                ))}
              </SelectPanel.List>
              {resultCount === 0 && <NoResults />}
              <SelectPanel.Footer className={classes.Footer}>
                <SelectPanel.ClearSelectionButton size="small" variant="invisible" disabled={draft.length === 0}>
                  Clear selection
                </SelectPanel.ClearSelectionButton>
                <div className={classes.FooterActions}>
                  {transactional ? (
                    <>
                      <SelectPanel.CancelButton size="small">Cancel</SelectPanel.CancelButton>
                      <SelectPanel.SubmitButton size="small" variant="primary">
                        Save
                      </SelectPanel.SubmitButton>
                    </>
                  ) : (
                    <SelectPanel.SubmitButton size="small">Done</SelectPanel.SubmitButton>
                  )}
                </div>
              </SelectPanel.Footer>
            </SelectPanel.Form>
          </SelectPanel.Content>
        </SelectPanel.Overlay>
      </SelectPanel.Root>
      <p className={classes.Muted}>Saved labels: {selectionLabel(committed)}</p>
    </div>
  )
}

export const CustomLayout = () => <CustomLayoutExample />
CustomLayout.play = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const canvas = within(canvasElement)
  const previousOverflow = canvasElement.ownerDocument.body.style.overflow
  await userEvent.click(canvas.getByRole('button', {name: 'Labels (1)'}))
  const body = within(canvasElement.ownerDocument.body)
  await userEvent.click(await body.findByRole('option', {name: /Enhancement/}))
  await expect(canvasElement.ownerDocument.body.style.overflow).toBe(previousOverflow)
  await expect(body.getByRole('option', {name: /Enhancement/})).toHaveAttribute('aria-selected', 'true')
  await userEvent.click(body.getByRole('button', {name: 'Done'}))
  await expect(canvas.getByText('Saved labels: Bug, Enhancement')).toBeVisible()
  await expect(canvasElement.ownerDocument.body.style.overflow).toBe(previousOverflow)
}

CustomLayout.parameters = {
  docs: {
    description: {
      story:
        'V1-style multi-selection: Escape, outside click, and Done apply the current selection. Search keeps focus while the active result changes.',
    },
  },
}

export const ExplicitApplyCancel = () => <CustomLayoutExample transactional />

ExplicitApplyCancel.parameters = {
  docs: {
    description: {
      story:
        'An explicit transactional alternative, not the default: Save commits the draft; Cancel, Escape, and outside click discard it.',
    },
  },
}

export const RovingFocus = () => <CustomLayoutExample focusStrategy="roving" />

RovingFocus.parameters = {
  docs: {
    description: {
      story:
        'Opt into focusStrategy="roving" to move DOM focus into list options. Save-on-dismiss behavior is unchanged.',
    },
  },
}

export const FormAssociatedSubmitButton: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The footer is a sibling of SelectPanel.Form. Its SubmitButton uses the form attribute to preserve native validation before saving the selection.',
      },
    },
  },
  render: () => {
    const formId = useId()
    const [saved, setSaved] = useState<SelectPanelValue[]>([])
    return (
      <div className={classes.Story}>
        <SelectPanel.Root focusStrategy="roving" selectionMode="multiple" defaultSelected={['bug']} onSubmit={setSaved}>
          <SelectPanel.Trigger trailingAction={TriangleDownIcon}>Choose labels</SelectPanel.Trigger>
          <SelectPanel.Overlay>
            <SelectPanel.Content>
              <SelectPanel.Header>
                <SelectPanel.Title>Save labels</SelectPanel.Title>
                <SelectPanel.CloseButton size="small" variant="invisible" />
              </SelectPanel.Header>
              <SelectPanel.Form id={formId} className={classes.Form}>
                <div className={classes.FormFields}>
                  <label htmlFor={`${formId}-reason`}>Reason for change (required)</label>
                  <input id={`${formId}-reason`} required />
                </div>
                <SelectPanel.List aria-label="Available labels">
                  {items.slice(0, 2).map(item => (
                    <LabelItem key={item.id} option={item} />
                  ))}
                </SelectPanel.List>
              </SelectPanel.Form>
              <SelectPanel.Footer className={classes.Footer}>
                <SelectPanel.SubmitButton form={formId} size="small" variant="primary">
                  Save
                </SelectPanel.SubmitButton>
              </SelectPanel.Footer>
            </SelectPanel.Content>
          </SelectPanel.Overlay>
        </SelectPanel.Root>
        <p className={classes.Muted}>Saved labels: {selectionLabel(saved)}</p>
      </div>
    )
  },
  play: async ({canvas, canvasElement, userEvent}) => {
    const trigger = canvas.getByRole('button', {name: 'Choose labels'})
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() => expect(body.getByRole('dialog', {name: 'Save labels'})).toBeVisible())
    const save = body.getByRole('button', {name: 'Save'})
    await userEvent.click(save)
    await expect(body.getByRole('dialog', {name: 'Save labels'})).toBeVisible()
    await expect(canvas.getByText('Saved labels: None')).toBeVisible()
    await userEvent.type(body.getByRole('textbox', {name: 'Reason for change (required)'}), 'Clarify the issue type')
    await userEvent.click(save)
    await expect(canvas.getByText('Saved labels: Bug')).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  },
}

export const HeaderActions = () => {
  const [selected, setSelected] = useState<SelectPanelValue[]>(['bug'])

  return (
    <div className={classes.Story}>
      <SelectPanel.Root selectionMode="multiple" selected={selected} onSelectedChange={setSelected}>
        <SelectPanel.Trigger trailingAction={TriangleDownIcon}>
          Labels with header actions ({selected.length})
        </SelectPanel.Trigger>
        <SelectPanel.Overlay width="large" displayCloseButton={false}>
          <SelectPanel.Content>
            <SelectPanel.Header className={classes.ActionHeader}>
              <div className={classes.HeaderCopy}>
                <SelectPanel.Title>Choose labels</SelectPanel.Title>
                <SelectPanel.Description>
                  Pick labels individually or select all enabled labels.
                </SelectPanel.Description>
              </div>
              <div className={classes.HeaderActions} role="group" aria-label="Label actions">
                <Button
                  type="button"
                  size="small"
                  variant="invisible"
                  onClick={() => setSelected(items.filter(item => !item.disabled).map(item => item.id))}
                >
                  Select all
                </Button>
                <SelectPanel.CloseButton size="small" aria-label="Close label picker" />
              </div>
            </SelectPanel.Header>
            <SelectPanel.List aria-label="Available labels">
              {items.map(item => (
                <LabelItem key={item.id} option={item} />
              ))}
            </SelectPanel.List>
          </SelectPanel.Content>
        </SelectPanel.Overlay>
      </SelectPanel.Root>
      <p className={classes.Muted}>Selected labels: {selectionLabel(selected)}</p>
    </div>
  )
}

HeaderActions.parameters = {
  docs: {
    description: {
      story:
        'Compose ordinary buttons and SelectPanel.CloseButton inside SelectPanel.Header. Select all updates the selection without dismissing the picker; the close button dismisses it and returns focus to the trigger. No header-actions prop or special slot is needed.',
    },
  },
}

function LabelDetails({item, returnFocusRef}: {item: LabelOption; returnFocusRef: RefObject<HTMLInputElement>}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <SelectPanel.Item
        value={item.id}
        disabled={item.disabled}
        secondaryActions={[{label: `Details for ${item.name}`, icon: InfoIcon, onClick: () => setOpen(true)}]}
      >
        {item.name}
        {/* eslint-disable-next-line primer-react/direct-slot-children -- SelectPanel.Item delegates these slots to ActionList.Item. */}
        <ActionList.Description variant="block">{item.description}</ActionList.Description>
      </SelectPanel.Item>
      {open ? <LabelDetailsDialog item={item} returnFocusRef={returnFocusRef} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function LabelDetailsDialog({
  item,
  returnFocusRef,
  onClose,
}: {
  item: LabelOption
  returnFocusRef: RefObject<HTMLInputElement>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  // Register this portaled dialog above the parent picker's outside-click handler.
  useOnOutsideClick({
    containerRef: dialogRef,
    onClickOutside: event => {
      event.preventDefault()
      onClose()
    },
  })
  return (
    <Dialog
      ref={dialogRef}
      title={`About ${item.name}`}
      subtitle={item.description}
      width="large"
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      initialFocusRef={backRef}
    >
      <p>Inspecting a label does not select it. Close this dialog to return to search with the same active label.</p>
      <Dialog.Footer>
        <Button ref={backRef} size="small" onClick={onClose}>
          Back to labels
        </Button>
      </Dialog.Footer>
    </Dialog>
  )
}

export const ListWithNestedDetails = () => {
  const searchRef = useRef<HTMLInputElement>(null)
  const [selected, setSelected] = useState<SelectPanelValue[]>([])
  const [filter, setFilter] = useState('')
  const filteredItems = filterItems(items, filter)

  return (
    <SelectPanel.Root
      selectionMode="multiple"
      selected={selected}
      onSelectedChange={setSelected}
      filterValue={filter}
      onFilterChange={setFilter}
    >
      <SelectPanel.Trigger trailingAction={TriangleDownIcon}>
        Labels with details ({selected.length})
      </SelectPanel.Trigger>
      <SelectPanel.Overlay width="large" displayCloseButton>
        <SelectPanel.Content>
          <SelectPanel.Header>
            <div>
              <SelectPanel.Title>Choose labels</SelectPanel.Title>
              <SelectPanel.Description>
                Select a label, or press Cmd/Ctrl+Shift+U to open its details. Escape returns to search.
              </SelectPanel.Description>
            </div>
          </SelectPanel.Header>
          <SelectPanel.SearchInput ref={searchRef} aria-label="Filter labels with details" placeholder="Find a label" />
          <SelectPanel.List aria-label="Labels and detail actions">
            {filteredItems.map(item => (
              <LabelDetails key={item.id} item={item} returnFocusRef={searchRef} />
            ))}
          </SelectPanel.List>
          {filteredItems.length === 0 && <NoResults />}
          <SelectPanel.Footer className={classes.Footer}>
            <span className={classes.Muted}>{selected.length} selected</span>
          </SelectPanel.Footer>
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  )
}

const RepositoryLanguage = asSlot(function RepositoryLanguage({language}: {language: string}) {
  // eslint-disable-next-line primer-react/direct-slot-children -- asSlot registers this wrapper as the trailing visual.
  return <ActionList.TrailingVisual>{language}</ActionList.TrailingVisual>
}, ActionList.TrailingVisual)
const onRepositoryDetails = fn()

export const WrappedTrailingVisualWithSecondaryActions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Wrapped trailing visuals retain their content and spacing beside supplemental actions, which match ActionList styling and align with the edge of the option.',
      },
    },
  },
  beforeEach: () => {
    onRepositoryDetails.mockClear()
  },
  render: () => (
    <SelectPanel.Root focusStrategy="roving">
      <SelectPanel.Trigger trailingAction={TriangleDownIcon}>Select repository</SelectPanel.Trigger>
      <SelectPanel.Overlay width="medium">
        <SelectPanel.Content>
          <SelectPanel.Header>
            <SelectPanel.Title>Choose a repository</SelectPanel.Title>
            <SelectPanel.CloseButton size="small" variant="invisible" aria-label="Close repository picker" />
          </SelectPanel.Header>
          <SelectPanel.List aria-label="Repositories">
            <SelectPanel.Item
              value="primer"
              secondaryActions={[{label: 'Repository details', icon: InfoIcon, onClick: onRepositoryDetails}]}
            >
              Primer
              <RepositoryLanguage language="TypeScript" />
            </SelectPanel.Item>
          </SelectPanel.List>
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  ),
  play: async ({canvas, canvasElement, userEvent}) => {
    const trigger = canvas.getByRole('button', {name: 'Select repository'})
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() => expect(body.getByRole('dialog', {name: 'Choose a repository'})).toBeVisible())
    const option = body.getByRole('option', {name: 'Primer TypeScript'})
    await expect(option).toBeVisible()
    await userEvent.click(body.getByTitle('Repository details'))
    await expect(onRepositoryDetails).toHaveBeenCalledOnce()
    await expect(option).toHaveAttribute('aria-selected', 'false')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  },
}

export const WithoutSearchInput = () => {
  const [selected, setSelected] = useState<SelectPanelValue[]>([])

  return (
    <SelectPanel.Root selectionMode="single" closeOnSelect selected={selected} onSelectedChange={setSelected}>
      <SelectPanel.Trigger trailingAction={TriangleDownIcon}>
        {selected.length > 0 ? selectionLabel(selected) : 'Choose a label'}
      </SelectPanel.Trigger>
      <SelectPanel.Overlay>
        <SelectPanel.Content>
          <SelectPanel.Header>
            <SelectPanel.Title>Choose a label</SelectPanel.Title>
          </SelectPanel.Header>
          <SelectPanel.List aria-label="Available labels">
            {items.map(item => (
              <LabelItem key={item.id} option={item} />
            ))}
          </SelectPanel.List>
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  )
}

export const InlineList = () => {
  const [selected, setSelected] = useState<SelectPanelValue[]>([])
  const [filter, setFilter] = useState('')
  const filteredItems = filterItems(items, filter)

  return (
    <SelectPanel.Root
      selectionMode="single"
      closeOnSelect={false}
      selected={selected}
      onSelectedChange={setSelected}
      filterValue={filter}
      onFilterChange={setFilter}
    >
      <SelectPanel.Content className={classes.InlinePanel}>
        <SelectPanel.Header>
          <div>
            <SelectPanel.Title as="h2">Primary label</SelectPanel.Title>
            <SelectPanel.Description>
              This picker stays in the page without a trigger or overlay.
            </SelectPanel.Description>
          </div>
        </SelectPanel.Header>
        <SelectPanel.SearchInput aria-label="Filter primary labels" placeholder="Find a label" />
        <SelectPanel.List aria-label="Primary label choices">
          {filteredItems.map(item => (
            <LabelItem key={item.id} option={item} />
          ))}
        </SelectPanel.List>
        {filteredItems.length === 0 && <NoResults />}
        <SelectPanel.Footer>
          <span className={classes.Muted}>Selected: {selectionLabel(selected)}</span>
        </SelectPanel.Footer>
      </SelectPanel.Content>
    </SelectPanel.Root>
  )
}

export const InlineItemActions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'An inline picker without search or an enclosing dialog. Removing an option from its supplemental-action dialog returns focus to an enabled remaining option.',
      },
    },
  },
  render: () => {
    const [availableItems, setAvailableItems] = useState(items)
    const [inspected, setInspected] = useState('None')
    return (
      <div className={classes.Story}>
        <SelectPanel.Root focusStrategy="roving">
          <SelectPanel.Content className={classes.InlinePanel}>
            <SelectPanel.Header>
              <div>
                <SelectPanel.Title as="h2">Label actions</SelectPanel.Title>
                <SelectPanel.Description>
                  Press Cmd/Ctrl+Shift+U on a label to inspect or remove it.
                </SelectPanel.Description>
              </div>
            </SelectPanel.Header>
            <SelectPanel.List aria-label="Available labels">
              {availableItems.map(item => (
                <SelectPanel.Item
                  key={item.id}
                  value={item.id}
                  disabled={item.disabled}
                  secondaryActions={[
                    {
                      label: `Remove ${item.name}`,
                      icon: TrashIcon,
                      onClick: () => setAvailableItems(current => current.filter(option => option.id !== item.id)),
                    },
                    {label: `Inspect ${item.name}`, icon: InfoIcon, onClick: () => setInspected(item.name)},
                  ]}
                >
                  {item.name}
                </SelectPanel.Item>
              ))}
            </SelectPanel.List>
          </SelectPanel.Content>
        </SelectPanel.Root>
        <p className={classes.Muted}>Last inspected: {inspected}</p>
      </div>
    )
  },
  play: async ({canvas, canvasElement, userEvent}) => {
    await userEvent.tab()
    await expect(canvas.getByRole('option', {name: 'Bug'})).toHaveFocus()
    await userEvent.keyboard('{Control>}{Shift>}u{/Shift}{/Control}')
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await body.findByRole('button', {name: 'Remove Bug'}))
    await waitFor(() => expect(canvas.getByRole('option', {name: 'Enhancement'})).toHaveFocus())
    await expect(canvas.queryByRole('option', {name: 'Bug'})).not.toBeInTheDocument()
  },
}

export const ResponsiveImmediateSelection = () => {
  const [selected, setSelected] = useState<SelectPanelValue[]>([])
  const [filter, setFilter] = useState('')
  const filteredItems = filterItems(items, filter)

  return (
    <FormControl>
      <FormControl.Label>Primary label</FormControl.Label>
      <SelectPanel.Root
        selectionMode="single"
        closeOnSelect
        selected={selected}
        onSelectedChange={setSelected}
        filterValue={filter}
        onFilterChange={setFilter}
      >
        <SelectPanel.Trigger trailingAction={TriangleDownIcon}>
          {selected.length > 0 ? selectionLabel(selected) : 'Choose a primary label'}
        </SelectPanel.Trigger>
        <SelectPanel.Overlay variant={{regular: 'modal', narrow: 'bottom-sheet'}}>
          <SelectPanel.Content>
            <SelectPanel.Header>
              <div>
                <SelectPanel.Title>Choose a primary label</SelectPanel.Title>
                <SelectPanel.Description>Selection applies immediately and closes this dialog.</SelectPanel.Description>
              </div>
              <SelectPanel.CloseButton size="small" variant="invisible" />
            </SelectPanel.Header>
            <SelectPanel.SearchInput aria-label="Filter primary labels" placeholder="Find a label" />
            <SelectPanel.List aria-label="Primary label choices">
              {filteredItems.map(item => (
                <LabelItem key={item.id} option={item} />
              ))}
            </SelectPanel.List>
            {filteredItems.length === 0 && <NoResults />}
          </SelectPanel.Content>
        </SelectPanel.Overlay>
      </SelectPanel.Root>
      <FormControl.Caption>The selected label is applied immediately.</FormControl.Caption>
    </FormControl>
  )
}

export const LegacyMessage: Story = {
  render: () => (
    <FeatureFlags flags={{primer_react_select_panel_composable_adapter: false}}>
      <SelectPanel.Message variant="warning" title="Some results are unavailable">
        Try another query.
      </SelectPanel.Message>
    </FeatureFlags>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The default message keeps its legacy markup and does not announce itself automatically.',
      },
    },
  },
}

export const ComposableMessage: Story = {
  render: () => (
    <FeatureFlags flags={{primer_react_select_panel_composable_adapter: true}}>
      <SelectPanel.Message variant="warning" title="Some results are unavailable">
        Try another query.
      </SelectPanel.Message>
      <SelectPanel.Message size="inline" variant="warning">
        Some results could not be loaded.
      </SelectPanel.Message>
    </FeatureFlags>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Enable primer_react_select_panel_composable_adapter to opt into automatic polite announcements and the compact inline layout.',
      },
    },
  },
}
