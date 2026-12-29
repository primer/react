import preview from '../../.storybook/preview'
import {action} from 'storybook/actions'
import Token from './Token'
import type {TokenProps} from './Token'
import {GitBranchIcon} from '@primer/octicons-react'
import type {ComponentType} from 'react'

type PlaygroundArgs = Omit<TokenProps, 'leadingVisual' | 'onRemove' | 'onClick'> & {
  leadingVisual: boolean
  onRemove: boolean
  onClick: boolean
}

const meta = preview.type<{args: PlaygroundArgs}>().meta({
  title: 'Components/Token',
  component: Token as ComponentType<Omit<TokenProps, 'leadingVisual' | 'onRemove' | 'onClick'>>,
  args: {
    text: 'token',
  },
})

export const Default = meta.story(() => <Token text="token" />)

export const Playground = meta.story({
  render: ({onRemove, onClick, leadingVisual, ...args}) => {
    return (
      <Token
        {...args}
        onRemove={onRemove ? action('onRemove') : undefined}
        onClick={onClick ? action('onClick') : undefined}
        leadingVisual={leadingVisual ? GitBranchIcon : undefined}
      />
    )
  },
  args: {
    text: 'Token',
    size: 'medium',
    isSelected: false,
    leadingVisual: false,
    hideRemoveButton: false,
    onRemove: false,
    onClick: false,
  },
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large', 'xlarge'],
    },
    isSelected: {
      control: {
        type: 'boolean',
      },
    },
    leadingVisual: {
      control: {
        type: 'boolean',
      },
      mapping: {
        true: GitBranchIcon,
        false: undefined,
      },
    },
    hideRemoveButton: {
      control: {
        type: 'boolean',
      },
    },
    onRemove: {
      control: {
        type: 'boolean',
      },
      mapping: {
        true: action('onRemove'),
        false: undefined,
      },
    },
    onClick: {
      control: {
        type: 'boolean',
      },
      mapping: {
        true: action('onClick'),
        false: undefined,
      },
    },
  },
})
