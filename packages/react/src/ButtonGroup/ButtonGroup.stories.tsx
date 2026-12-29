import preview from '../../.storybook/preview'
import ButtonGroup from './ButtonGroup'
import type {ComponentProps} from 'react'
import type {ButtonProps} from '../Button'
import {Button} from '../Button'

type ButtonGroupStoryArgs = ComponentProps<typeof ButtonGroup> &
  ButtonProps & {
    buttonCount: number
    theme?: unknown
    forwardedAs?: string
    sx?: unknown
  }

const meta = preview.type<{args: ButtonGroupStoryArgs}>().meta({
  title: 'Components/ButtonGroup',
  component: ButtonGroup,
  argTypes: {
    as: {table: {disable: true}},
    ref: {table: {disable: true}},
    theme: {table: {disable: true}},
    forwardedAs: {table: {disable: true}},
    sx: {table: {disable: true}},
  },
})

export const Default = meta.story(() => (
  <ButtonGroup>
    <Button>Button 1</Button>
    <Button>Button 2</Button>
    <Button>Button 3</Button>
  </ButtonGroup>
))

export const Playground = meta.story({
  render: args => {
    const {buttonCount = 3, as, ref, theme, forwardedAs, sx, ...buttonProps} = args
    void [as, ref, theme, forwardedAs, sx]
    const buttons = Array.from({length: buttonCount}, (_, i) => (
      <Button key={i} {...buttonProps}>
        {`Button ${i + 1}`}
      </Button>
    ))

    return <ButtonGroup>{buttons}</ButtonGroup>
  },
  args: {
    size: 'medium',
    disabled: false,
    buttonCount: 3,
    children: null,
  },
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium'],
    },
    disabled: {
      control: {
        type: 'boolean',
      },
    },
    buttonCount: {
      control: {
        type: 'number',
        min: 2,
        max: 6,
        step: 1,
      },
      description: 'Number of buttons in the group (2-6)',
    },
  },
})
