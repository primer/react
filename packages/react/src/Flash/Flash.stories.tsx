import preview from '../../.storybook/preview'
import Flash from './Flash'

const meta = preview.meta({
  title: 'Deprecated/Components/Flash',
  component: Flash,
})

export const Default = meta.story(() => <Flash>Default</Flash>)

export const Playground = meta.story({
  render: args => <Flash {...args}>Default</Flash>,
  args: {
    variant: 'default',
  },
  argTypes: {
    as: {
      controls: false,
      table: {
        disable: true,
      },
    },
    ref: {
      controls: false,
      table: {
        disable: true,
      },
    },
  },
})
