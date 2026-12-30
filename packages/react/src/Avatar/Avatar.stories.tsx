import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import type {AvatarProps} from './Avatar'
import Avatar, {DEFAULT_AVATAR_SIZE} from './Avatar'
import {parseSizeFromArgs} from './storyHelpers'

const meta = preview.type<{args: ComponentProps<typeof Avatar>}>().meta({
  title: 'Components/Avatar',
  component: Avatar,
})

type Args = {
  size?: number
  sizeAtNarrow?: number
  sizeAtRegular?: number
  sizeAtWide?: number
} & Omit<AvatarProps, 'size'>

export const Default = meta.story(() => <Avatar src="https://avatars.githubusercontent.com/u/7143434?v=4" />)

export const Playground = meta.type<{args: Args}>().story({
  render: args => {
    return (
      <Avatar
        size={parseSizeFromArgs(args)}
        square={args.square}
        hideBorder={args.hideBorder}
        src="https://avatars.githubusercontent.com/u/7143434?v=4"
        alt="mona"
      />
    )
  },
  args: {
    size: DEFAULT_AVATAR_SIZE,
    hideBorder: false,
    src: 'https://avatars.githubusercontent.com/u/7143434?v=4',
  },
  argTypes: {
    size: {
      control: {
        type: 'number',
      },
    },
    sizeAtNarrow: {
      name: 'size.narrow',
      control: {
        type: 'number',
      },
    },
    sizeAtRegular: {
      name: 'size.regular',
      control: {
        type: 'number',
      },
    },
    sizeAtWide: {
      name: 'size.wide',
      control: {
        type: 'number',
      },
    },
    alt: {
      controls: false,
      table: {
        disable: true,
      },
    },
  },
})
