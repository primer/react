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
  {date, datetime, children, noTitle, absoluteFormat, ...props},
  ref,
) {
  const absoluteFormatWasSet = React.useRef(false)
  const shouldForwardAbsoluteFormat =
    absoluteFormat !== undefined ||
    (absoluteFormatWasSet.current && !Object.prototype.hasOwnProperty.call(props, 'absolute-format'))
  absoluteFormatWasSet.current = absoluteFormat !== undefined

  if (datetime) date = new Date(datetime)
  return (
    <RelativeTimeComponent
      {...props}
      ref={ref}
      date={date}
      {...(shouldForwardAbsoluteFormat ? {absoluteFormat} : {})}
      no-title={noTitle ? '' : undefined}
      data-component="RelativeTime"
    >
      {children || date?.toLocaleDateString('en', localeOptions) || ''}
    </RelativeTimeComponent>
  )
})

export type RelativeTimeProps = ComponentProps<typeof RelativeTimeComponent>
export default RelativeTime
