import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import {SkeletonText} from './SkeletonText'

const meta = preview.type<{args: ComponentProps<typeof SkeletonText>}>().meta({
  title: 'Components/Skeleton/SkeletonText/Features',
  component: SkeletonText,
})

export const WithMaxWidth = meta.story(() => <SkeletonText maxWidth={200} />)

export const WithMultipleLines = meta.story(() => <SkeletonText lines={3} />)

export const Display = meta.story(() => <SkeletonText size="display" />)

export const Subtitle = meta.story(() => <SkeletonText size="subtitle" />)

export const TitleLarge = meta.story(() => <SkeletonText size="titleLarge" />)

export const TitleMedium = meta.story(() => <SkeletonText size="titleMedium" />)

export const TitleSmall = meta.story(() => <SkeletonText size="titleSmall" />)

export const BodyLarge = meta.story(() => <SkeletonText size="bodyLarge" />)

export const BodyMedium = meta.story(() => <SkeletonText size="bodyMedium" />)

export const BodySmall = meta.story(() => <SkeletonText size="bodySmall" />)
