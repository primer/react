import preview from '../../.storybook/preview'
import Heading from './Heading'

const meta = preview.meta({
  title: 'Components/Heading',
  component: Heading,
})

export const Default = meta.story(() => <Heading>Default H2 Heading</Heading>)

export const Playground = meta.story({
  render: args => <Heading {...args}>Heading</Heading>,
  args: {
    as: 'h2',
  },
  argTypes: {
    as: {
      control: {
        type: 'radio',
      },
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    },
    variant: {
      control: {
        type: 'radio',
      },
      options: ['large', 'medium', 'small'],
    },
  },
})
