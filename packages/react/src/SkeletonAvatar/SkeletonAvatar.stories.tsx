import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import {SkeletonAvatar, type SkeletonAvatarProps} from './SkeletonAvatar'
import {parseSizeFromArgs} from '../Avatar/storyHelpers'
import {DEFAULT_AVATAR_SIZE} from '../Avatar/Avatar'

const meta = preview.type<{args: ComponentProps<typeof SkeletonAvatar>}>().meta({
  title: 'Components/Skeleton/SkeletonAvatar',
  component: SkeletonAvatar,
})

type Args = {
  size?: number
  sizeAtNarrow?: number
  sizeAtRegular?: number
  sizeAtWide?: number
} & Omit<SkeletonAvatarProps, 'size'>

export const Default = meta.story(() => <SkeletonAvatar />)

export const Playground = meta.type<{args: Args}>().story({
  render: args => {
    return <SkeletonAvatar size={parseSizeFromArgs(args)} square={args.square} />
  },
  args: {
    size: DEFAULT_AVATAR_SIZE,
    square: false,
  },
  argTypes: {
    square: {
      control: {
        type: 'boolean',
      },
    },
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
  },
})
