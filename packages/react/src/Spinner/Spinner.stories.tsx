import preview from '../../.storybook/preview'
import Spinner from './Spinner'

const meta = preview.meta({
  title: 'Components/Spinner',
  component: Spinner,
})

export const Default = meta.story(() => <Spinner />)

export const Playground = meta.story({
  args: {
    size: 'medium',
  },
  argTypes: {
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
  },
})
