import type {Meta, StoryObj} from '@storybook/react-vite'
import {Button} from './Button'

const meta: Meta<typeof Button> = {
  title: 'Base/Components/Button',
  component: Button,
  args: {
    children: 'Save changes',
  },
  argTypes: {
    disabled: {control: 'boolean'},
    focusableWhenDisabled: {control: 'boolean'},
  },
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Playground: Story = {
  args: {
    disabled: false,
    focusableWhenDisabled: false,
  },
}
