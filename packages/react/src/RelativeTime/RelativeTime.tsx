import {useContext, useState} from 'react'
import {RelativeTimeElement} from '@github/relative-time-element'
import type {ComponentProps} from '../utils/types'
import {createComponent} from '../utils/create-component'
import {RelativeTimeContext} from './RelativeTimeContext'
import {
  getFormattedText,
  getTitle,
  type RelativeTimeFormatOptions,
  type RelativeTimePrecision,
} from './formatRelativeTime'

const RelativeTimeComponent = createComponent(RelativeTimeElement, 'relative-time')

const localeOptions: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
} satisfies Intl.DateTimeFormatOptions

function RelativeTime({
  date,
  datetime,
  children,
  noTitle,
  live: liveProp,
  referenceTime: referenceTimeProp,
  ...props
}: RelativeTimeProps) {
  const context = useContext(RelativeTimeContext)
  const live = liveProp ?? context.live ?? true
  const referenceTime = referenceTimeProp ?? context.referenceTime
  // Only read when frozen; captures the clock once at mount when no reference time is given.
  const [mountTime] = useState(() => Date.now())

  if (datetime) date = new Date(datetime)

  if (!live && date && !Number.isNaN(date.getTime())) {
    const now = referenceTime !== undefined && Number.isFinite(referenceTime) ? referenceTime : mountTime
    const lang = props.lang || 'en'
    const timeZone = props.timeZone || 'UTC'
    const text = getFormattedText(getFrozenFormatOptions(props, lang, timeZone), date, now)
    const title = props.title ?? (noTitle ? undefined : getTitle(date, lang, timeZone, undefined))
    return (
      // Without a datetime the element skips its own clock-based formatting and timers, and
      // mirrors the pre-formatted children. Remount when the text changes so it re-mirrors.
      <RelativeTimeComponent
        key={text}
        {...props}
        title={title}
        no-title={noTitle ? '' : undefined}
        data-component="RelativeTime"
      >
        {text}
      </RelativeTimeComponent>
    )
  }

  return (
    <RelativeTimeComponent {...props} date={date} no-title={noTitle ? '' : undefined} data-component="RelativeTime">
      {children || date?.toLocaleDateString('en', localeOptions) || ''}
    </RelativeTimeComponent>
  )
}

function getFrozenFormatOptions(
  props: Omit<RelativeTimeProps, 'date' | 'datetime' | 'children' | 'noTitle' | 'live' | 'referenceTime'>,
  lang: string,
  timeZone: string,
): RelativeTimeFormatOptions {
  const format = props.format ?? 'auto'
  return {
    format,
    tense: props.tense,
    precision: toFormatterPrecision(props.precision),
    threshold: props.threshold,
    // Match the element's default rather than the locale-aware default of the formatter.
    prefix: props.prefix ?? (format === 'datetime' ? '' : 'on'),
    formatStyle: props.formatStyle,
    lang,
    timeZone,
    second: props.second,
    minute: props.minute,
    hour: props.hour,
    weekday: props.weekday,
    day: props.day,
    month: props.month,
    year: props.year,
    timeZoneName: props.timeZoneName as RelativeTimeFormatOptions['timeZoneName'],
  }
}

function toFormatterPrecision(precision: RelativeTimeProps['precision']): RelativeTimePrecision | undefined {
  if (precision === 'millisecond') return 'second'
  if (precision === 'week') return 'day'
  return precision
}

export type RelativeTimeProps = ComponentProps<typeof RelativeTimeComponent> & {
  /**
   * Whether the timestamp updates with the client clock. Defaults to `true`.
   * Pass `false` with `referenceTime` to always format against `referenceTime` without
   * timers, for example in tests and stories.
   */
  live?: boolean
  /** Time to format against when `live` is `false`, in milliseconds since the epoch. */
  referenceTime?: number
}
export default RelativeTime
