import preview from '../../.storybook/preview'
import type {TruncateProps} from './Truncate'
import Truncate from './Truncate'

const meta = preview.type<{args: TruncateProps}>().meta({
  title: 'Components/Truncate',
  component: Truncate,
})

export const Default = meta.story(() => <Truncate title="Some example text">Some example text</Truncate>)

export const Playground = meta.story({
  render: (args: TruncateProps) => <Truncate {...args}>{args.title}</Truncate>,
  args: {
    title: 'Some example text',
    expandable: false,
    inline: false,
    maxWidth: 125,
  },
  argTypes: {
    title: {
      type: 'string',
    },
    expandable: {
      controls: {
        type: 'boolean',
      },
    },
    inline: {
      controls: {
        type: 'boolean',
      },
    },
    maxWidth: {
      type: 'number',
    },
    ref: {
      controls: false,
      table: {
        disable: true,
      },
    },
    theme: {
      controls: false,
      table: {
        disable: true,
      },
    },
    as: {
      controls: false,
      table: {
        disable: true,
      },
    },
    forwardedAs: {
      controls: false,
      table: {
        disable: true,
      },
    },
  },
})
