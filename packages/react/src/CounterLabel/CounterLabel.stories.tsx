import preview from '../../.storybook/preview'
import CounterLabel from './CounterLabel'

const meta = preview.meta({
  title: 'Components/CounterLabel',
  component: CounterLabel,
})

export const Default = meta.story(() => <CounterLabel>12</CounterLabel>)

export const Playground = meta.story({
  render: args => <CounterLabel {...args}>12</CounterLabel>,
  args: {
    variant: 'primary',
  },
  argTypes: {
    variant: {
      control: 'radio',
      options: ['primary', 'secondary'],
    },
  },
})
