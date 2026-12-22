import type React from 'react'
import type {getAnchoredPosition} from '@primer/behaviors'
import type {RelativeTimeElement} from '@github/relative-time-element'
import type {IconProps} from '@primer/octicons-react'

type PositionSettings = NonNullable<Parameters<typeof getAnchoredPosition>[2]>

type DependencyProps = PositionSettings &
  Partial<
    Pick<RelativeTimeElement, 'datetime' | 'date' | 'format' | 'precision' | 'noTitle' | 'onRelativeTimeUpdated'>
  > &
  Pick<IconProps, 'fill'> &
  React.HTMLAttributes<HTMLDivElement>

export function DependencyProps({datetime}: DependencyProps) {
  return <div>{datetime}</div>
}
