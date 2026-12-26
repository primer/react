import preview from '../../.storybook/preview'
import Heading from '../Heading'
import Popover, {type PopoverProps, type PopoverContentProps} from './Popover'
import Text from '../Text'
import {Button} from '../Button'

const meta = preview.meta({
  title: 'Components/Popover',
  component: Popover,
})

export const Default = meta.story(() => (
  <Popover relative open={true} caret="top">
    <Popover.Content style={{marginTop: 'var(--base-size-8)'}}>
      <Heading style={{fontSize: 'var(--text-title-size-small)'}}>Popover heading</Heading>
      <Text as="p">Message about popovers</Text>
      <Button>Got it!</Button>
    </Popover.Content>
  </Popover>
))

export const Playground = meta.type<{args: PopoverProps & PopoverContentProps}>().story({
  render: args => (
    <Popover {...args}>
      <Popover.Content
        style={{marginTop: 'var(--base-size-8)'}}
        width={args.width || 'small'}
        height={args.height}
        overflow={args.overflow}
      >
        <Heading style={{fontSize: 'var(--text-title-size-small)'}}>Popover heading</Heading>
        <Text as="p">Message about popovers</Text>
        <Button>Got it!</Button>
      </Popover.Content>
    </Popover>
  ),
  args: {
    caret: 'top',
    open: true,
    relative: true,
    width: 'small',
    height: 'fit-content',
  },
  argTypes: {
    caret: {
      control: {
        type: 'radio',
      },
      options: [
        'top',
        'bottom',
        'left',
        'right',
        'bottom-left',
        'bottom-right',
        'top-left',
        'top-right',
        'left-bottom',
        'left-top',
        'right-bottom',
        'right-top',
      ],
    },
    open: {
      control: {
        type: 'boolean',
      },
    },
    relative: {
      control: {
        type: 'boolean',
      },
    },
    width: {
      control: {
        type: 'radio',
      },
      options: ['xsmall', 'small', 'medium', 'large', 'auto', 'xlarge'],
    },
    height: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large', 'auto', 'xlarge', 'fit-content'],
    },
  },
})

export const Nested = meta.story(() => (
  <Popover open relative caret="bottom">
    <Popover.Content>
      Outer
      <Popover open relative caret="top">
        <Popover.Content>Inner</Popover.Content>
      </Popover>
    </Popover.Content>
  </Popover>
))
