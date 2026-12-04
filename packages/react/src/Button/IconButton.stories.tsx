import preview from '../../.storybook/preview'
import type {ComponentProps, ReactElement} from 'react'
import {EyeClosedIcon, EyeIcon, SearchIcon, XIcon, HeartIcon} from '@primer/octicons-react'
import {IconButton} from '.'
import type {DistributiveOmit} from '../utils/modern-polymorphic'

const icons = {
  EyeClosedIcon: <EyeClosedIcon />,
  EyeIcon: <EyeIcon />,
  SearchIcon: <SearchIcon />,
  XIcon: <XIcon />,
  HeartIcon: <HeartIcon />,
}

type PlaygroundArgs = DistributiveOmit<ComponentProps<typeof IconButton>, 'icon'> & {
  icon: keyof typeof icons | ReactElement<unknown>
}

const meta = preview.type<{args: PlaygroundArgs}>().meta({
  title: 'Components/IconButton',
})

const isIconName = (icon: PlaygroundArgs['icon']): icon is keyof typeof icons => {
  return typeof icon === 'string' && icon in icons
}

export const Playground = meta.story({
  render: ({icon, ...args}) => <IconButton {...args} icon={isIconName(icon) ? icons[icon] : icon} />,
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    disabled: {
      control: {
        type: 'boolean',
      },
    },
    inactive: {
      control: {
        type: 'boolean',
      },
    },
    variant: {
      control: {
        type: 'radio',
      },
      options: ['default', 'primary', 'danger', 'invisible'],
    },
    icon: {
      options: Object.keys(icons),
      control: {type: 'select'},
      mapping: icons,
    },
  },
  args: {
    size: 'medium',
    disabled: false,
    inactive: false,
    variant: 'default',
    'aria-label': 'Favorite',
    icon: 'HeartIcon',
  },
})

export const Default = meta.story(() => <IconButton icon={<HeartIcon />} aria-label="Favorite" />)
