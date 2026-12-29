import preview from '../../.storybook/preview'
import type {AvatarStackProps} from './AvatarStack'
import AvatarStack from './AvatarStack'
import Avatar from '../Avatar'
import {parseSizeFromArgs} from '../Avatar/storyHelpers'

const meta = preview.type<{args: AvatarStackProps}>().meta({
  title: 'Components/AvatarStack',
  component: AvatarStack,
})

type Args = {
  size?: number
  sizeAtNarrow?: number
  sizeAtRegular?: number
  sizeAtWide?: number
} & Omit<AvatarStackProps, 'size'>

export const Default = meta.story(() => (
  <AvatarStack>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const Playground = meta.type<{args: Args}>().story({
  render: args => (
    <AvatarStack
      size={parseSizeFromArgs(args)}
      alignRight={args.alignRight}
      disableExpand={args.disableExpand}
      variant={args.variant}
      shape={args.shape}
    >
      <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
      <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
      <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
      <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
    </AvatarStack>
  ),
  args: {
    children: null,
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
  },
})
