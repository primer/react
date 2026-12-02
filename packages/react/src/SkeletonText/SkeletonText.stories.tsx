import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import {SkeletonText} from './SkeletonText'

const meta = preview.type<{args: ComponentProps<typeof SkeletonText>}>().meta({
  title: 'Components/Skeleton/SkeletonText',
  component: SkeletonText,
})

export const Default = meta.story(() => <SkeletonText />)

export const Playground = meta.story({
  args: {
    size: 'bodyMedium',
    lines: 1,
  },
  argTypes: {
    lines: {
      control: {type: 'range', min: 1, max: 10, step: 1},
    },
    maxWidth: {
      type: 'string',
    },
    size: {
      control: {
        type: 'select',
      },
      options: [
        'bodySmall',
        'bodyMedium',
        'bodyLarge',
        'titleSmall',
        'titleMedium',
        'titleLarge',
        'display',
        'subtitle',
      ],
    },
  },
})
