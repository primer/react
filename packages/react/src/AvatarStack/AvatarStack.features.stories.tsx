import preview from '../../.storybook/preview'
import AvatarStack from './AvatarStack'
import Avatar from '../Avatar'
import {SkeletonAvatar} from '../SkeletonAvatar'

const meta = preview.meta({
  title: 'Components/AvatarStack/Features',
  component: AvatarStack,
})

export const AlignLeft = meta.story(() => (
  <AvatarStack>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const AlignRight = meta.story(() => (
  <AvatarStack alignRight>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const DisableExpandOnHover = meta.story(() => (
  <AvatarStack disableExpand>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const CustomSizeOnParent = meta.story(() => (
  <AvatarStack size={32}>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const CustomSizeOnParentResponsive = meta.story(() => (
  <AvatarStack size={{narrow: 32, regular: 48, wide: 64}}>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

// the smallest size of the children avatars will be used
export const CustomSizeOnChildren = meta.story(() => (
  <AvatarStack>
    <Avatar size={20} alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar size={32} alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar size={48} alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar size={64} alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const WithSquareAvatars = meta.story(() => (
  <AvatarStack shape="square">
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
    <Avatar alt="GitHub logo" src="https://avatars.githubusercontent.com/github" />
    <Avatar alt="Atom logo" src="https://avatars.githubusercontent.com/atom" />
    <Avatar alt="GitHub Desktop logo" src="https://avatars.githubusercontent.com/u/13171334?v=4" />
  </AvatarStack>
))

export const WithSkeletonAvatars = meta.story(() => (
  <AvatarStack size={40}>
    <SkeletonAvatar />
    <SkeletonAvatar size={24} />
    <SkeletonAvatar />
  </AvatarStack>
))

export const WithSquareSkeletonAvatars = meta.story(() => (
  <AvatarStack shape="square" size={40}>
    <SkeletonAvatar />
    <SkeletonAvatar size={24} />
    <SkeletonAvatar />
  </AvatarStack>
))

// the smallest size of the children avatars will be used at each breakpoint
export const CustomSizeOnChildrenResponsive = meta.story(() => (
  <AvatarStack>
    <Avatar
      size={{narrow: 16, regular: 32, wide: 48}}
      alt="Primer logo"
      src="https://avatars.githubusercontent.com/u/7143434?v=4"
    />
    <Avatar
      size={{narrow: 32, regular: 48, wide: 64}}
      alt="GitHub logo"
      src="https://avatars.githubusercontent.com/github"
    />
    <Avatar
      size={{narrow: 48, regular: 64, wide: 96}}
      alt="Atom logo"
      src="https://avatars.githubusercontent.com/atom"
    />
    <Avatar
      size={{narrow: 64, regular: 96, wide: 120}}
      alt="GitHub Desktop logo"
      src="https://avatars.githubusercontent.com/u/13171334?v=4"
    />
  </AvatarStack>
))

export const WithSingleAvatar = meta.story(() => (
  <AvatarStack>
    <Avatar alt="Primer logo" src="https://avatars.githubusercontent.com/u/7143434?v=4" />
  </AvatarStack>
))
