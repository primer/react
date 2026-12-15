import preview from '../../.storybook/preview'
import type {ElementType} from 'react'
import Octicon from './Octicon'
import {HeartFillIcon} from '@primer/octicons-react'

type OcticonStoryArgs = {
  'aria-label'?: string
  icon?: ElementType
  size?: number
  verticalAlign?: 'middle' | 'text-bottom' | 'text-top' | 'top' | 'unset'
}

const meta = preview.type<{args: OcticonStoryArgs}>().meta({
  title: 'Deprecated/Components/Octicon',
})

export const Default = meta.story(() => <Octicon icon={HeartFillIcon} aria-label="Like" size={32} />)

export const Playground = meta.story({
  render: ({'aria-label': ariaLabel, icon: _icon, ...args}) => {
    return <Octicon icon={HeartFillIcon} aria-label={ariaLabel ? ariaLabel : undefined} {...args} />
  },
  args: {
    'aria-label': 'Heart',
    size: 32,
  },
  argTypes: {
    size: {
      control: {
        type: 'number',
      },
    },
    verticalAlign: {
      type: 'string',
      control: {type: 'select'},
      options: ['middle', 'text-bottom', 'text-top', 'top', 'unset'],
    },
    icon: {
      controls: false,
      table: {
        disable: true,
      },
    },
    as: {
      controls: false,
      table: {
        disable: true,
      },
    },
  },
})
