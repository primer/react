import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import Label from './Label'

const meta = preview.type<{args: ComponentProps<typeof Label>}>().meta({
  title: 'Components/Label',
  component: Label,
})

export const Playground = meta.story({
  render: args => <Label {...args}>Label</Label>,
  args: {
    variant: 'default',
    size: 'small',
  },
  argTypes: {
    variant: {
      options: [
        'default',
        'primary',
        'secondary',
        'accent',
        'success',
        'attention',
        'severe',
        'danger',
        'done',
        'sponsors',
      ],
      control: {type: 'select'},
    },
    size: {
      options: ['small', 'large'],
      control: {type: 'inline-radio'},
    },
    ref: {
      control: false,
      table: {
        disable: true,
      },
    },
  },
})

export const Default = meta.story(() => <Label>Default</Label>)
