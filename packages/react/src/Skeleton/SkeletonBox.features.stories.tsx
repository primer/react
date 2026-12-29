import preview from '../../.storybook/preview'
import {type ComponentProps} from 'react'
import {SkeletonBox} from './SkeletonBox'

const meta = preview.type<{args: ComponentProps<typeof SkeletonBox>}>().meta({
  title: 'Components/Skeleton/SkeletonBox/Features',
  component: SkeletonBox,
})

export const CustomHeight = meta.story(() => <SkeletonBox height="4rem" />)

export const CustomWidth = meta.story(() => <SkeletonBox width="300px" />)

export const WithDelay = meta.story(() => <SkeletonBox delay="long" />)
