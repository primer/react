import preview from '../../.storybook/preview'
import type {SegmentedControlIconButtonProps} from './SegmentedControlIconButton'
import SegmentedControlIconButton from './SegmentedControlIconButton'
import {SegmentedControl} from '.'
import {EyeIcon, FileCodeIcon, PeopleIcon} from '@primer/octicons-react'

const icons = {FileCodeIcon, EyeIcon, PeopleIcon}

const meta = preview.type<{args: SegmentedControlIconButtonProps}>().meta({
  title: 'Components/SegmentedControl/SegmentedControl.IconButton',
  component: SegmentedControlIconButton,
  args: {
    'aria-label': 'Icon label',
    icon: FileCodeIcon,
    selected: false,
    defaultSelected: false,
    disabled: false,
  },
  argTypes: {
    'aria-label': {
      control: false,
    },
    icon: {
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
    disabled: {
      type: 'boolean',
    },
  },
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
  render: args => <SegmentedControlIconButton {...args} aria-label="Icon label" />,
})
