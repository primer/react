import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import StateLabel from './StateLabel'

const meta = preview.type<{args: ComponentProps<typeof StateLabel>}>().meta({
  title: 'Components/StateLabel',
  component: StateLabel,
})

export const Default = meta.story(() => <StateLabel status="issueOpened">Open</StateLabel>)

export const Playground = meta.story({
  render: args => <StateLabel {...args}>Label</StateLabel>,
  args: {
    status: 'issueOpened',
  },
  argTypes: {
    ref: {
      controls: false,
      table: {
        disable: true,
      },
    },
  },
})
