import type {Meta, StoryObj} from '@storybook/react-vite'
import {Button} from '../Button'
import {Popover, Root, Trigger} from './Tooltip'

const meta: Meta<typeof Popover> = {
  title: 'Base/Components/Tooltip',
  component: Popover,
  args: {
    children: 'Copies the link to your clipboard',
    style: {
      padding: 'var(--base-size-8)',
      color: 'var(--fgColor-onEmphasis)',
      backgroundColor: 'var(--bgColor-emphasis)',
      borderRadius: 'var(--borderRadius-medium)',
    },
  },
  render: args => {
    return (
      <Root>
        <Trigger render={<Button>Copy link</Button>} />
        <Popover {...args} />
      </Root>
    )
  },
  decorators: [
    Story => {
      return (
        <div style={{paddingBlock: '4rem', display: 'grid', justifyItems: 'center'}}>
          <Story />
        </div>
      )
    },
  ],
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Playground: Story = {
  args: {
    placement: 'above',
    alignment: 'center',
  },
  argTypes: {
    placement: {control: 'radio', options: ['above', 'below', 'start', 'end']},
    alignment: {control: 'radio', options: ['start', 'center', 'end']},
  },
}
