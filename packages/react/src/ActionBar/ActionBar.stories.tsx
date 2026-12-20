import preview from '../../.storybook/preview'
import type {ComponentProps} from 'react'
import ActionBar from '.'
import {
  BoldIcon,
  CodeIcon,
  ItalicIcon,
  SearchIcon,
  LinkIcon,
  FileAddedIcon,
  QuoteIcon,
  ListUnorderedIcon,
  ListOrderedIcon,
  TasklistIcon,
} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Experimental/Components/ActionBar',
})

export const Playground = meta.type<{args: ComponentProps<typeof ActionBar>}>().story({
  render: ({'aria-labelledby': _, ...args}) => (
    <ActionBar {...args} aria-label="Formatting tools">
      <ActionBar.IconButton icon={<BoldIcon />} aria-label="Bold"></ActionBar.IconButton>
      <ActionBar.IconButton icon={<ItalicIcon />} aria-label="Italic"></ActionBar.IconButton>
      <ActionBar.Divider />
      <ActionBar.IconButton icon={<CodeIcon />} aria-label="Code"></ActionBar.IconButton>
    </ActionBar>
  ),
  args: {
    'aria-label': 'Formatting tools',
    children: null,
    size: 'medium',
    flush: false,
    gap: 'condensed',
  },
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    flush: {
      control: {
        type: 'boolean',
      },
    },
    gap: {
      control: {type: 'radio'},
      options: ['none', 'condensed'],
      description: 'Horizontal gap scale between items',
      table: {defaultValue: {summary: 'condensed'}},
    },
  },
})

export const Default = meta.story(() => (
  <ActionBar aria-label="Formatting tools">
    <ActionBar.IconButton icon={<BoldIcon />} aria-label="Bold"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<ItalicIcon />} aria-label="Italic"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<CodeIcon />} aria-label="Code"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<LinkIcon />} aria-label="Link"></ActionBar.IconButton>
    <ActionBar.Divider />
    <ActionBar.IconButton icon={<FileAddedIcon />} aria-label="File Added"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<SearchIcon />} aria-label="Search"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<QuoteIcon />} aria-label="Insert Quote"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<ListUnorderedIcon />} aria-label="Unordered List"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<ListOrderedIcon />} aria-label="Ordered List"></ActionBar.IconButton>
    <ActionBar.IconButton
      icon={<TasklistIcon />}
      aria-label="Task List"
      onClick={() => alert('Task List clicked')}
    ></ActionBar.IconButton>
  </ActionBar>
))

const BoldButton = () => <ActionBar.IconButton icon={<BoldIcon />} aria-label="Bold"></ActionBar.IconButton>

const FormattingButtons = () => (
  <>
    <BoldButton />
    <ActionBar.IconButton icon={<ItalicIcon />} aria-label="Italic"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<CodeIcon />} aria-label="Code"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<LinkIcon />} aria-label="Link"></ActionBar.IconButton>
  </>
)

const AdvancedFormattingButtons = () => (
  <>
    <ActionBar.IconButton icon={<FileAddedIcon />} aria-label="File Added"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<SearchIcon />} aria-label="Search"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<QuoteIcon />} aria-label="Insert Quote"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<ListUnorderedIcon />} aria-label="Unordered List"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<ListOrderedIcon />} aria-label="Ordered List"></ActionBar.IconButton>
    <ActionBar.IconButton icon={<TasklistIcon />} aria-label="Task List"></ActionBar.IconButton>
  </>
)

export const DeepChildTree = meta.story(() => (
  <ActionBar aria-label="Formatting tools">
    <FormattingButtons />
    <ActionBar.Divider />
    <AdvancedFormattingButtons />
  </ActionBar>
))

export const MultipleKeybindingHints = meta.story(() => (
  <ActionBar aria-label="Formatting tools">
    <ActionBar.IconButton icon={<BoldIcon />} aria-label="Bold" keybindingHint={['Mod+B', 'Control+B']} />
    <ActionBar.IconButton icon={<ItalicIcon />} aria-label="Italic" keybindingHint={['Mod+I', 'Control+I']} />
    <ActionBar.IconButton icon={<CodeIcon />} aria-label="Code" keybindingHint="Mod+E" />
  </ActionBar>
))
