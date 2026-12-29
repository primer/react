import preview from '../../.storybook/preview'
import Pagehead from './Pagehead'
import Heading from '../Heading'

const meta = preview.meta({
  title: 'Deprecated/Components/Pagehead',
  component: Pagehead,
})

export const Default = meta.story(() => (
  <Pagehead>
    <Heading as="h2" variant="small">
      Pagehead
    </Heading>
  </Pagehead>
))

export const Playground = meta.story({
  render: args => (
    <Pagehead {...args}>
      <Heading as="h2" variant="small">
        Pagehead
      </Heading>
    </Pagehead>
  ),
  args: {
    as: 'div',
  },
  argTypes: {
    as: {
      control: {
        type: 'select',
        options: ['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      },
    },
  },
})
