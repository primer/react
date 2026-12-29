import preview from '../../.storybook/preview'
import Text from './Text'

const meta = preview.meta({
  title: 'Components/Text',
  component: Text,
})

export const Default = meta.story(() => <Text>Default Text</Text>)

export const Playground = meta.story({
  render: args => <Text {...args}>Playground</Text>,
  args: {
    as: 'span',
    size: 'medium',
    weight: 'normal',
  },
  argTypes: {
    as: {
      type: 'string',
    },
    ref: {
      controls: false,
      table: {
        disable: true,
      },
    },
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    weight: {
      control: {
        type: 'radio',
      },
      options: ['light', 'normal', 'medium', 'semibold'],
    },
    whiteSpace: {
      control: {
        type: 'radio',
      },
      options: ['pre', 'normal', 'nowrap', 'pre-wrap', 'pre-line'],
    },
  },
})
