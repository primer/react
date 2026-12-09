import preview from '../../.storybook/preview'
import {EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon, ChevronRightIcon} from '@primer/octicons-react'
import {LinkButton} from '.'
import {OcticonArgType} from '../utils/story-helpers'

const meta = preview.meta({
  title: 'Components/LinkButton',
})

export const Playground = meta.story({
  render: args => <LinkButton {...args}>Default</LinkButton>,
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    variant: {
      control: {
        type: 'radio',
      },
      options: ['default', 'primary', 'danger', 'invisible', 'outline', 'link'],
    },
    alignContent: {
      control: {
        type: 'radio',
      },
      options: ['center', 'start'],
    },
    block: {
      control: {
        type: 'boolean',
      },
    },
    leadingVisual: OcticonArgType([EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon]),
    trailingVisual: OcticonArgType([EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon]),
    trailingAction: OcticonArgType([ChevronRightIcon]),
    href: {control: 'text'},
    loading: {
      control: {
        type: 'boolean',
      },
    },
  },
  args: {
    block: false,
    size: 'medium',
    variant: 'default',
    alignContent: 'center',
    trailingVisual: null,
    leadingVisual: null,
    href: '#',
    loading: false,
  },
})

export const Default = meta.story(() => <LinkButton href="#">Default</LinkButton>)
