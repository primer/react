import preview from '../../.storybook/preview'
import CircleBadge from './CircleBadge'
import {ZapIcon} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Deprecated/Components/CircleBadge',
  component: CircleBadge,
})

export const Default = meta.story(() => (
  <CircleBadge>
    <CircleBadge.Icon icon={ZapIcon} aria-label="User badge" />
  </CircleBadge>
))

export const Playground = meta.story({
  render: args => (
    <CircleBadge {...args}>
      <CircleBadge.Icon icon={ZapIcon} aria-label="Zap" />
    </CircleBadge>
  ),
  args: {
    variant: 'medium',
    size: undefined,
    inline: false,
    as: 'div',
  },
  argTypes: {
    variant: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    size: {
      control: {
        type: 'number',
      },
    },
    inline: {
      control: {
        type: 'boolean',
      },
    },
  },
})
