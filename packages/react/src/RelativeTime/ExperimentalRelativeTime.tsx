import type React from 'react'
import {forwardRef, useContext, useEffect, useRef, useState, useSyncExternalStore} from 'react'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {RelativeTimeContext} from './RelativeTimeContext'

type RelativeTimeFormat = 'auto' | 'datetime' | 'duration' | 'elapsed' | 'micro' | 'relative'
type RelativeTimeTense = 'auto' | 'past' | 'future'
type RelativeTimePrecision = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

export interface ExperimentalRelativeTimeUpdatedEvent extends Event {
  oldText: string
  newText: string
  oldTitle: string
  newTitle: string
}

function createRelativeTimeUpdatedEvent(
  oldText: string,
  newText: string,
  oldTitle: string,
  newTitle: string,
): ExperimentalRelativeTimeUpdatedEvent {
  return Object.assign(new Event('relative-time-updated', {bubbles: true, composed: true}), {
    oldText,
    newText,
    oldTitle,
    newTitle,
  })
}

export interface ExperimentalRelativeTimeProps extends Omit<React.ComponentPropsWithoutRef<'time'>, 'dateTime'> {
  date?: Date | null
  datetime?: string
  format?: RelativeTimeFormat
  tense?: RelativeTimeTense
  precision?: RelativeTimePrecision
  threshold?: string
  prefix?: string
  formatStyle?: 'long' | 'short' | 'narrow'
  /** Locale shared by the server and client. Defaults to English, not the host locale. */
  lang?: string
  /** Time zone shared by the server and client. Defaults to UTC. */
  timeZone?: string
  hourCycle?: Intl.DateTimeFormatOptions['hourCycle']
  /**
   * Request timestamp in milliseconds since the epoch. Serialize the same value to
   * the client to render relative text during SSR without a hydration mismatch.
   * Without it, SSR renders an absolute date and enhances it after hydration.
   */
  referenceTime?: number
  /** User preference for absolute timestamps. Duration formats remain durations. */
  preferAbsoluteTime?: boolean
  /**
   * Whether the timestamp updates with the client clock after mount. Defaults to `true`.
   * Pass `false` with `referenceTime` to always format against `referenceTime` without
   * timers, for example in tests and stories.
   */
  live?: boolean
  second?: Intl.DateTimeFormatOptions['second'] | ''
  minute?: Intl.DateTimeFormatOptions['minute'] | ''
  hour?: Intl.DateTimeFormatOptions['hour'] | ''
  weekday?: Intl.DateTimeFormatOptions['weekday'] | ''
  day?: Intl.DateTimeFormatOptions['day'] | ''
  month?: Intl.DateTimeFormatOptions['month'] | ''
  year?: Intl.DateTimeFormatOptions['year'] | ''
  timeZoneName?: Intl.DateTimeFormatOptions['timeZoneName'] | ''
  noTitle?: boolean
  onRelativeTimeUpdated?: ((event: ExperimentalRelativeTimeUpdatedEvent) => void) | null
}

interface Duration {
  year: number
  month: number
  week: number
  day: number
  hour: number
  minute: number
  second: number
}

const units: RelativeTimePrecision[] = ['year', 'month', 'day', 'hour', 'minute', 'second']
const formatterCache = new Map<
  string,
  Intl.DateTimeFormat | Intl.RelativeTimeFormat | Intl.NumberFormat | Intl.ListFormat
>()
// Bound the cache: applications may render arbitrary combinations of locales and options.
const formatterCacheLimit = 100
const subscribeToClient = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

function getCachedFormatter<
  T extends Intl.DateTimeFormat | Intl.RelativeTimeFormat | Intl.NumberFormat | Intl.ListFormat,
>(key: string, createFormatter: () => T): T {
  const cached = formatterCache.get(key)
  if (cached) return cached as T

  const formatter = createFormatter()
  if (formatterCache.size >= formatterCacheLimit) {
    formatterCache.delete(formatterCache.keys().next().value!)
  }
  formatterCache.set(key, formatter)
  return formatter
}

function getFormatterCacheKey(locale: string, options: unknown) {
  return `${locale}|${JSON.stringify(options)}`
}

function getDate(date: Date | null | undefined, datetime: string | undefined) {
  if (datetime !== undefined) {
    // ISO date-times without an offset otherwise use the host's local time zone.
    const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(datetime) ? `${datetime}Z` : datetime
    const parsed = new Date(normalized)
    return Number.isNaN(parsed.getTime()) ? undefined : parsed
  }

  return date && !Number.isNaN(date.getTime()) ? date : undefined
}

function elapsedTime(date: Date, now: number, precision: RelativeTimePrecision): Duration {
  const difference = date.getTime() - now
  const sign = Math.sign(difference)
  const seconds = Math.floor(Math.abs(difference) / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)
  const years = Math.floor(months / 12)
  const precisionIndex = units.indexOf(precision)

  return {
    year: precisionIndex >= 0 ? years * sign : 0,
    month: precisionIndex >= 1 ? (months - years * 12) * sign : 0,
    week: 0,
    day: precisionIndex >= 2 ? (days - months * 30) * sign : 0,
    hour: precisionIndex >= 3 ? (hours - days * 24) * sign : 0,
    minute: precisionIndex >= 4 ? (minutes - hours * 60) * sign : 0,
    second: precisionIndex >= 5 ? (seconds - minutes * 60) * sign : 0,
  }
}

function getRelativeTimeUnit(duration: Duration, now: number): [number, Intl.RelativeTimeFormatUnit] {
  const sign = Math.sign(
    duration.year ||
      duration.month ||
      duration.week ||
      duration.day ||
      duration.hour ||
      duration.minute ||
      duration.second,
  )
  let years = Math.abs(duration.year)
  let months = Math.abs(duration.month)
  let weeks = Math.abs(duration.week)
  let days = Math.abs(duration.day)
  let hours = Math.abs(duration.hour)
  let minutes = Math.abs(duration.minute)
  let seconds = Math.abs(duration.second)

  if (seconds >= 55) minutes += Math.round(seconds / 60)
  if (minutes || hours || days || weeks || months || years) seconds = 0
  if (minutes >= 55) hours += Math.round(minutes / 60)
  if (hours || days || weeks || months || years) minutes = 0
  if (days && hours >= 12) days += Math.round(hours / 24)
  if (!days && hours >= 21) days += Math.round(hours / 24)
  if (days || weeks || months || years) hours = 0

  if (days >= 27 || years + months + days) {
    const relativeTo = new Date(now)
    // Calendar arithmetic must not depend on the host's time zone or DST rules.
    const currentYear = relativeTo.getUTCFullYear()
    const currentMonth = relativeTo.getUTCMonth()
    const currentDate = relativeTo.getUTCDate()
    const newMonthDate = new Date(relativeTo)
    newMonthDate.setUTCDate(1)
    newMonthDate.setUTCFullYear(currentYear + years * sign)
    newMonthDate.setUTCMonth(currentMonth + months * sign + 1)
    newMonthDate.setUTCDate(0)
    const monthDateCorrection = Math.max(0, currentDate - newMonthDate.getUTCDate())
    const newDate = new Date(relativeTo)
    // Normalize the day first so Feb 29 cannot overflow into March in a non-leap target year.
    newDate.setUTCDate(1)
    newDate.setUTCFullYear(currentYear + years * sign)
    newDate.setUTCMonth(currentMonth + months * sign)
    newDate.setUTCDate(currentDate - monthDateCorrection + days * sign)
    const yearDiff = newDate.getUTCFullYear() - relativeTo.getUTCFullYear()
    const monthDiff = newDate.getUTCMonth() - relativeTo.getUTCMonth()
    const daysDiff = Math.abs(Math.round((Number(newDate) - Number(relativeTo)) / 86_400_000)) + monthDateCorrection
    const monthsDiff = Math.abs(yearDiff * 12 + monthDiff)

    if (daysDiff < 27) {
      if (days >= 6) {
        weeks += Math.round(days / 7)
        days = 0
      } else {
        days = daysDiff
      }
      months = years = 0
    } else if (monthsDiff <= 11) {
      months = monthsDiff
      years = 0
    } else {
      months = 0
      years = Math.floor(monthsDiff / 12)
    }
    if (months || years) days = 0
  }

  if (years) months = 0
  if (weeks >= 4) months += Math.round(weeks / 4)
  if (months || years) weeks = 0
  if (days && weeks && !months && !years) {
    weeks += Math.round(days / 7)
    days = 0
  }

  const rounded: Duration = {
    year: years * sign,
    month: months * sign,
    week: weeks * sign,
    day: days * sign,
    hour: hours * sign,
    minute: minutes * sign,
    second: seconds * sign,
  }
  for (const unit of ['year', 'month', 'week', 'day', 'hour', 'minute', 'second'] as const) {
    if (rounded[unit] !== 0) return [rounded[unit], unit]
  }

  return [0, 'second']
}

function applyDuration(date: Date, duration: string) {
  const match = duration.match(
    /^([-+])?P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/,
  )
  if (!match) return undefined

  const sign = match[1] === '-' ? -1 : 1
  const values = match.slice(2).map(value => Number(value || 0) * sign)
  const [years, months, weeks, days, hours, minutes, seconds] = values
  const result = new Date(date)

  result.setUTCFullYear(result.getUTCFullYear() + years)
  result.setUTCMonth(result.getUTCMonth() + months)
  result.setUTCDate(result.getUTCDate() + weeks * 7 + days)
  result.setUTCHours(result.getUTCHours() + hours)
  result.setUTCMinutes(result.getUTCMinutes() + minutes)
  result.setUTCSeconds(result.getUTCSeconds() + seconds)

  return result
}

function getThresholdMilliseconds(now: number, threshold: string | undefined) {
  if (!threshold) return undefined
  const end = applyDuration(new Date(now), threshold)
  return end && Number.isFinite(end.getTime()) ? Math.abs(end.getTime() - now) : undefined
}

function isWithinThreshold(date: Date, now: number, threshold: string) {
  const thresholdDate = applyDuration(new Date(now), threshold)
  const validThresholdDate = thresholdDate ?? applyDuration(new Date(now), 'P30D')!
  return Math.abs(date.getTime() - now) < Math.abs(validThresholdDate.getTime() - now)
}

function getDateTimeOptions({
  date,
  now,
  format,
  second,
  minute,
  hour,
  weekday,
  day,
  month,
  year,
  timeZoneName,
  timeZone = 'UTC',
  hourCycle,
  formatStyle = 'short',
  lang = 'en',
}: Pick<
  ExperimentalRelativeTimeProps,
  | 'second'
  | 'minute'
  | 'hour'
  | 'weekday'
  | 'day'
  | 'month'
  | 'year'
  | 'timeZoneName'
  | 'timeZone'
  | 'hourCycle'
  | 'formatStyle'
  | 'lang'
> & {
  date: Date
  now: number
  format: RelativeTimeFormat
}): Intl.DateTimeFormatOptions {
  const yearOptions = {year: 'numeric', timeZone} as const
  const yearFormatter = getCachedFormatter(
    `datetime:${getFormatterCacheKey(lang, yearOptions)}`,
    () => new Intl.DateTimeFormat(lang, yearOptions),
  )
  return {
    second: second || undefined,
    minute: minute || undefined,
    hour: hour || undefined,
    weekday: weekday === '' ? undefined : (weekday ?? (format === 'datetime' ? formatStyle : undefined)),
    day: day === '' ? undefined : (day ?? 'numeric'),
    month: month === '' ? undefined : (month ?? (format === 'datetime' ? formatStyle : 'short')),
    year:
      year === ''
        ? undefined
        : (year ?? (yearFormatter.format(date) === yearFormatter.format(new Date(now)) ? undefined : 'numeric')),
    timeZoneName: timeZoneName || undefined,
    timeZone,
    hourCycle,
  }
}

function getDurationText(
  duration: Duration,
  locale: string,
  style: 'long' | 'short' | 'narrow',
  precision: RelativeTimePrecision,
) {
  const values = Object.fromEntries(
    Object.entries(duration)
      .filter(([, value]) => value !== 0)
      .map(([unit, value]) => [`${unit}s`, Math.abs(value)]),
  )

  if (Object.keys(values).length === 0) values[`${precision}s`] = 0

  // Use the same algorithm on both hosts, even if only one supports DurationFormat.

  const parts = Object.entries(values).map(([unit, value]) => {
    const options = {
      style: 'unit',
      unit: unit.slice(0, -1) as Intl.NumberFormatOptions['unit'],
      unitDisplay: style,
    } satisfies Intl.NumberFormatOptions
    const formatter = getCachedFormatter(
      `number:${getFormatterCacheKey(locale, options)}`,
      () => new Intl.NumberFormat(locale, options),
    )
    return formatter.format(value as number)
  })
  const listOptions = {style: 'short', type: 'unit'} as const
  const listFormatter = getCachedFormatter(
    `list:${getFormatterCacheKey(locale, listOptions)}`,
    () => new Intl.ListFormat(locale, listOptions),
  )
  return listFormatter.format(parts)
}

function getFormattedText(props: ExperimentalRelativeTimeProps, date: Date | undefined, now: number) {
  if (!date) return undefined

  const {
    format = 'auto',
    tense = 'auto',
    precision = format === 'micro' ? 'minute' : 'second',
    threshold = 'P30D',
    lang = 'en',
    prefix = format === 'datetime' || !/^en(?:-|$)/i.test(lang) ? '' : 'on',
    formatStyle = format === 'micro' || format === 'elapsed' ? 'narrow' : 'long',
  } = props
  if (props.preferAbsoluteTime && format !== 'duration' && format !== 'elapsed') {
    return getPreferredAbsoluteText(date, now, lang, props.timeZone ?? 'UTC', props.hourCycle)
  }
  const duration = elapsedTime(date, now, precision)
  const microThreshold = getThresholdMilliseconds(now, props.threshold)
  const microWithinThreshold = microThreshold === undefined || Math.abs(date.getTime() - now) <= microThreshold
  const formatAsDuration = format === 'duration' || format === 'elapsed' || (format === 'micro' && microWithinThreshold)

  if (formatAsDuration) {
    const constrainedDuration =
      (tense === 'past' && date.getTime() >= now) || (tense === 'future' && date.getTime() <= now)
        ? {year: 0, month: 0, week: 0, day: 0, hour: 0, minute: 0, second: 0}
        : duration
    const [value, unit] = getRelativeTimeUnit(constrainedDuration, now)

    if (format === 'micro') {
      const microUnit = value === 0 ? 'minute' : unit
      if (tense !== 'auto') {
        const options = {numeric: 'always', style: formatStyle} as const
        const formatter = getCachedFormatter(
          `relative:${getFormatterCacheKey(lang, options)}`,
          () => new Intl.RelativeTimeFormat(lang, options),
        )
        return formatter.format(Math.max(1, Math.abs(value)) * (tense === 'past' ? -1 : 1), microUnit)
      }
      const numberOptions = {style: 'unit', unit: microUnit, unitDisplay: formatStyle} as const
      const formatter = getCachedFormatter(
        `number:${getFormatterCacheKey(lang, numberOptions)}`,
        () => new Intl.NumberFormat(lang, numberOptions),
      )
      return formatter.format(Math.max(1, Math.abs(value)))
    }

    return getDurationText(constrainedDuration, lang, formatStyle, precision)
  }

  if ((format === 'auto' || format === 'relative') && (tense !== 'auto' || isWithinThreshold(date, now, threshold))) {
    const constrainedDuration =
      (tense === 'past' && date.getTime() >= now) || (tense === 'future' && date.getTime() <= now)
        ? {year: 0, month: 0, week: 0, day: 0, hour: 0, minute: 0, second: 0}
        : duration
    const [value, unit] = getRelativeTimeUnit(constrainedDuration, now)
    const relativeValue = unit === 'second' && Math.abs(value) < 10 ? 0 : value
    const relativeOptions = {numeric: 'auto', style: formatStyle} as const
    const formatter = getCachedFormatter(
      `relative:${getFormatterCacheKey(lang, relativeOptions)}`,
      () => new Intl.RelativeTimeFormat(lang, relativeOptions),
    )
    return formatter.format(relativeValue, relativeValue === 0 ? precision : unit)
  }

  const dateTimeOptions = getDateTimeOptions({...props, date, now, format})
  const formatter = getCachedFormatter(
    `datetime:${getFormatterCacheKey(lang, dateTimeOptions)}`,
    () => new Intl.DateTimeFormat(lang, dateTimeOptions),
  )
  return `${prefix} ${formatter.format(date)}`.trim()
}

function getPreferredAbsoluteText(
  date: Date,
  now: number,
  lang: string,
  timeZone: string,
  hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
) {
  function format(value: Date, options: Intl.DateTimeFormatOptions) {
    const resolved = {...options, timeZone, hourCycle}
    return getCachedFormatter(
      `datetime:${getFormatterCacheKey(lang, resolved)}`,
      () => new Intl.DateTimeFormat(lang, resolved),
    ).format(value)
  }
  const today = new Date(now)
  const timeOptions = {hour: 'numeric', minute: '2-digit', timeZoneName: 'short'} as const
  const dateOptions = {year: 'numeric', month: 'numeric', day: 'numeric'} as const
  if (format(date, dateOptions) === format(today, dateOptions)) {
    const label = getCachedFormatter(
      `relative:${lang}:today`,
      () => new Intl.RelativeTimeFormat(lang, {numeric: 'auto'}),
    ).format(0, 'day')
    return `${label.charAt(0).toLocaleUpperCase(lang)}${label.slice(1)} ${format(date, timeOptions)}`
  }
  const sameYear = format(date, {year: 'numeric'}) === format(today, {year: 'numeric'})
  return format(date, {...timeOptions, day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric'})
}

function getTitle(
  date: Date | undefined,
  lang: string,
  timeZone: string,
  hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
) {
  if (!date) return undefined
  const options = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone,
    hourCycle,
  } satisfies Intl.DateTimeFormatOptions
  const formatter = getCachedFormatter(
    `datetime:${getFormatterCacheKey(lang, options)}`,
    () => new Intl.DateTimeFormat(lang, options),
  )
  return formatter.format(date)
}

function getUpdateInterval(
  date: Date | undefined,
  format: RelativeTimeFormat,
  precision: RelativeTimePrecision,
  now: number,
  threshold: string | undefined,
) {
  if (!date) return undefined
  if (format === 'datetime') return 3_600_000
  if ((format === 'duration' || format === 'elapsed') && precision === 'second') return 1000
  if ((format === 'duration' || format === 'elapsed') && precision === 'minute') return 60_000

  const difference = Math.abs(now - date.getTime())
  const future = date.getTime() > now
  let interval = 1000
  if (difference >= 3_600_000) {
    interval = future ? Math.min(3_600_000, difference - 3_600_000 + 1000) : 3_600_000
  } else if (difference >= 60_000) {
    interval = future ? Math.min(60_000, difference - 60_000 + 1000) : 60_000
  }
  const microThreshold = format === 'micro' ? getThresholdMilliseconds(now, threshold) : undefined
  if (microThreshold !== undefined) {
    const untilBoundary = future ? difference - microThreshold : microThreshold - difference
    if (untilBoundary >= 0) {
      interval = Math.min(interval, Math.max(1, untilBoundary + (future ? 0 : 1)))
    }
  }
  return interval
}

const ExperimentalRelativeTime = forwardRef<HTMLTimeElement, ExperimentalRelativeTimeProps>(
  function ExperimentalRelativeTime(
    {
      children,
      date: dateProp,
      datetime,
      format = 'auto',
      tense,
      precision: precisionProp,
      threshold,
      prefix,
      second,
      minute,
      hour,
      weekday,
      day,
      month,
      year,
      timeZoneName,
      timeZone: timeZoneProp,
      hourCycle: hourCycleProp,
      lang: langProp,
      referenceTime: referenceTimeProp,
      preferAbsoluteTime: preferAbsoluteTimeProp,
      live: liveProp,
      formatStyle,
      noTitle,
      onRelativeTimeUpdated,
      title,
      ...timeProps
    },
    forwardedRef,
  ) {
    const context = useContext(RelativeTimeContext)
    const lang = langProp ?? context.lang ?? 'en'
    const timeZone = timeZoneProp ?? context.timeZone ?? 'UTC'
    const hourCycle = hourCycleProp ?? context.hourCycle
    const requestedReferenceTime = referenceTimeProp ?? context.referenceTime
    const referenceTime =
      requestedReferenceTime !== undefined && Number.isFinite(requestedReferenceTime)
        ? requestedReferenceTime
        : undefined
    const preferAbsoluteTime = preferAbsoluteTimeProp ?? context.preferAbsoluteTime
    const live = liveProp ?? context.live ?? true
    const date = getDate(dateProp, datetime)
    const timestamp = date?.getTime()
    const [now, setNow] = useState(() => Date.now())
    // React uses the server snapshot during hydration, including deferred Suspense
    // boundaries. Client-only mounts can format immediately without a fallback pass.
    const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot)
    const renderTime = isClient && (live || referenceTime === undefined) ? now : referenceTime
    const precision = precisionProp ?? (format === 'micro' ? 'minute' : 'second')
    const formattedText =
      renderTime === undefined
        ? date &&
          getCachedFormatter(
            `fallback:${lang}:${timeZone}`,
            () => new Intl.DateTimeFormat(lang, {month: 'short', day: 'numeric', year: 'numeric', timeZone}),
          ).format(date)
        : getFormattedText(
            {
              format,
              tense,
              precision,
              threshold,
              prefix,
              second,
              minute,
              hour,
              weekday,
              day,
              month,
              year,
              timeZoneName,
              lang,
              timeZone,
              hourCycle,
              formatStyle,
              preferAbsoluteTime,
            },
            date,
            renderTime,
          )
    const displayedText = !isClient && children !== undefined ? children : (formattedText ?? children)
    const formattedTitle = title ?? (noTitle ? undefined : getTitle(date, lang, timeZone, hourCycle))
    const elementRef = useRef<HTMLTimeElement>(null)
    const ref = useMergedRefs(forwardedRef, elementRef)
    const previous = useRef<{text: string; title: string} | undefined>(undefined)

    useEffect(() => {
      if (timestamp === undefined || !live) return
      // A prop change may restart a clock that was idle or only updating hourly.
      setNow(Date.now())
      const date = new Date(timestamp)
      let timer: number
      function schedule() {
        const interval = getUpdateInterval(date, format, precision, Date.now(), threshold)!
        timer = window.setTimeout(() => {
          setNow(Date.now())
          // Recompute the cadence: future dates move from hours to seconds away.
          schedule()
        }, interval)
      }
      schedule()
      return () => window.clearTimeout(timer)
    }, [timestamp, format, precision, threshold, live])

    useEffect(() => {
      const element = elementRef.current
      if (!element || !onRelativeTimeUpdated) return
      const listener = onRelativeTimeUpdated as EventListener
      element.addEventListener('relative-time-updated', listener)
      return () => element.removeEventListener('relative-time-updated', listener)
    }, [onRelativeTimeUpdated])

    useEffect(() => {
      const element = elementRef.current
      if (!element) return
      const next = {text: element.textContent, title: element.getAttribute('title') ?? ''}
      const old = previous.current
      previous.current = next
      if (old && (next.text !== old.text || next.title !== old.title)) {
        element.dispatchEvent(createRelativeTimeUpdatedEvent(old.text, next.text, old.title, next.title))
      }
    })

    return (
      <time
        ref={ref}
        {...timeProps}
        lang={lang}
        dateTime={date?.toISOString()}
        title={formattedTitle}
        data-component="RelativeTime"
      >
        {displayedText}
      </time>
    )
  },
)

export default ExperimentalRelativeTime
