import preview from '../../.storybook/preview'
import type {SegmentedControlButtonProps} from './SegmentedControlButton'
import SegmentedControlButton from './SegmentedControlButton'
import {SegmentedControl} from '.'
import {EyeIcon, FileCodeIcon, PeopleIcon} from '@primer/octicons-react'

const unset = undefined
const icons = {unset, FileCodeIcon, EyeIcon, PeopleIcon}

const meta = preview.type<{args: SegmentedControlButtonProps}>().meta({
  title: 'Components/SegmentedControl/SegmentedControl.Button',
  component: SegmentedControlButton,
  decorators: [
    Story => {
      return (
        <SegmentedControl>
          <Story />
        </SegmentedControl>
      )
    },
  ],
})

export const Playground = meta.story({
  args: {
    children: 'Option',
    leadingVisual: undefined,
    selected: false,
    defaultSelected: false,
  },
  argTypes: {
    children: {
      type: 'string',
    },
    leadingVisual: {
      control: 'select',
      options: Object.keys(icons),
      mapping: icons,
    },
    selected: {
      type: 'boolean',
    },
    defaultSelected: {
      type: 'boolean',
    },
    count: {
      type: 'number',
    },
  },
})
