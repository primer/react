import React from 'react'
import {RelativeTimeElement} from '@github/relative-time-element'
import type {ComponentProps} from '../utils/types'
import {createComponent} from '../utils/create-component'

const RelativeTimeComponent = createComponent(RelativeTimeElement, 'relative-time')

const localeOptions: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
} satisfies Intl.DateTimeFormatOptions
const RelativeTime: React.ForwardRefExoticComponent<
  React.PropsWithoutRef<RelativeTimeProps> & React.RefAttributes<RelativeTimeElement>
> = React.forwardRef<RelativeTimeElement, RelativeTimeProps>(function RelativeTime(
  {date, datetime, children, noTitle, absoluteFormat, hourCycle, ...props},
  ref,
) {
  const nativeAbsoluteFormat = 'absolute-format' in props ? props['absolute-format'] : undefined
  const nativeHourCycle = 'hour-cycle' in props ? props['hour-cycle'] : undefined

  if (datetime) date = new Date(datetime)
  if (date && Number.isNaN(date.getTime())) date = undefined
  return (
    <RelativeTimeComponent
      {...props}
      ref={ref}
      date={date}
      absolute-format={absoluteFormat ?? nativeAbsoluteFormat}
      hour-cycle={hourCycle ?? nativeHourCycle}
      no-title={noTitle ? '' : undefined}
      data-component="RelativeTime"
    >
      {children || date?.toLocaleDateString('en', localeOptions) || ''}
    </RelativeTimeComponent>
  )
})

export type RelativeTimeProps = ComponentProps<typeof RelativeTimeComponent>
export default RelativeTime
