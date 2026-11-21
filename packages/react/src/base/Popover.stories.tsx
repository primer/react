import type {Meta, StoryObj} from '@storybook/react-vite'
import {Close, Popover, Root, Trigger} from './Popover'

const meta = {
  title: 'Base/Components/Popover',
  component: Root,
} satisfies Meta<typeof Root>

export default meta

type Story = StoryObj<typeof Root>

export const Default: Story = {
  render: args => (
    <Root {...args}>
      <Trigger>Toggle popover</Trigger>
      <Popover>Anchored to the trigger by default</Popover>
    </Root>
  ),
}

export const Playground: Story = {
  render: args => (
    <Root {...args}>
      <Trigger>Toggle popover</Trigger>
      <Popover>
        Popover content
        <Close>Close popover</Close>
      </Popover>
    </Root>
  ),
  args: {
    id: 'popover-playground',
    popover: 'auto',
  },
  argTypes: {
    id: {
      control: 'text',
    },
    popover: {
      control: 'radio',
      options: ['auto', 'hint', 'manual'],
    },
  },
}
