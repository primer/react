import preview from '../../../.storybook/preview'
import FilteredSearch from './FilteredSearch'
import {ActionList} from '../../ActionList'
import {ActionMenu} from '../../ActionMenu'
import TextInput from '../../TextInput'
import {SearchIcon} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Deprecated/Components/FilteredSearch',
  component: FilteredSearch,
})

export const Default = meta.story(() => (
  <FilteredSearch>
    <ActionMenu>
      <ActionMenu.Button as="summary">Filter</ActionMenu.Button>
      <ActionMenu.Overlay>
        <ActionList>
          <ActionList.Item>Item 1</ActionList.Item>
          <ActionList.Item>Item 2</ActionList.Item>
          <ActionList.Item>Item 3</ActionList.Item>
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
    <TextInput aria-label="Filtered search" leadingVisual={SearchIcon} />
  </FilteredSearch>
))

export const Playground = meta.story({
  render: args => (
    <FilteredSearch {...args}>
      <ActionMenu>
        <ActionMenu.Button as="summary">Filter</ActionMenu.Button>
        <ActionMenu.Overlay>
          <ActionList>
            <ActionList.Item>Item 1</ActionList.Item>
            <ActionList.Item>Item 2</ActionList.Item>
            <ActionList.Item>Item 3</ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
      <TextInput aria-label="Filtered search" leadingVisual={SearchIcon} />
    </FilteredSearch>
  ),
  args: {},
  argTypes: {},
})
