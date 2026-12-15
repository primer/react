import preview from '../../.storybook/preview'
import {EyeClosedIcon, EyeIcon, SearchIcon, TriangleDownIcon, XIcon, HeartIcon} from '@primer/octicons-react'
import {Button} from '.'
import type {ButtonProps} from '.'
import {OcticonArgType} from '../utils/story-helpers'

const meta = preview.meta({
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
})

export const Playground = meta.type<{args: ButtonProps}>().story({
  render: args => <Button {...args} />,
  args: {
    children: 'Button',
    block: false,
    size: 'medium',
    disabled: false,
    inactive: false,
    variant: 'default',
    alignContent: 'center',
    loading: false,
    trailingVisual: null,
    leadingVisual: null,
    trailingAction: null,
    labelWrap: false,
    'aria-disabled': false,
  },
  argTypes: {
    children: {control: {type: 'text'}},
    'aria-disabled': {
      control: {
        type: 'boolean',
      },
    },
    count: {
      control: {
        type: 'number',
      },
    },
    leadingVisual: OcticonArgType([EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon]),
    trailingVisual: OcticonArgType([EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon]),
    trailingAction: OcticonArgType([TriangleDownIcon]),
  },
})

export const Default = meta.story(() => <Button>Default</Button>)
