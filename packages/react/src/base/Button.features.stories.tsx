import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect} from 'storybook/test'
import {Button} from './Button'

const meta: Meta<typeof Button> = {
  title: 'Base/Components/Button/Features',
  component: Button,
}

export default meta

type Story = StoryObj<typeof meta>

export const DisabledFocus: Story = {
  render: () => {
    return (
      <>
        <p>Press Tab to move from the enabled button to the focusable disabled button.</p>
        <Button>Enabled</Button> <Button disabled>Disabled</Button>{' '}
        <Button disabled focusableWhenDisabled>
          Focusable when disabled
        </Button>
      </>
    )
  },
  play: async ({canvas, userEvent}) => {
    const enabled = canvas.getByRole('button', {name: 'Enabled'})
    const disabled = canvas.getByRole('button', {name: 'Disabled'})
    const focusableWhenDisabled = canvas.getByRole('button', {name: 'Focusable when disabled'})

    await expect(disabled).toBeDisabled()
    await expect(focusableWhenDisabled).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(enabled)
    await userEvent.tab()
    await expect(focusableWhenDisabled).toHaveFocus()
  },
}
