import preview from '../../.storybook/preview'
import {SkeletonBox} from './SkeletonBox'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof SkeletonBox>}>().meta({
  title: 'Components/Skeleton/SkeletonBox',
  component: SkeletonBox,
})

export const Default = meta.story(() => <SkeletonBox />)

export const Playground = meta.story({
  argTypes: {
    height: {
      type: 'string',
    },
    width: {
      type: 'string',
    },
  },
})
