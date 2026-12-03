// Pure formatting shared by frozen (non-live) timestamps. Mirrors the output of
// @github/relative-time-element, but formats against an explicit `now` with
// host-independent locale and time zone defaults.

export type RelativeTimeFormat = 'auto' | 'datetime' | 'duration' | 'elapsed' | 'micro' | 'relative'
export type RelativeTimeTense = 'auto' | 'past' | 'future'
export type RelativeTimePrecision = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

export interface RelativeTimeFormatOptions {
  format?: RelativeTimeFormat
  tense?: RelativeTimeTense
  precision?: RelativeTimePrecision
  threshold?: string
  prefix?: string
  formatStyle?: 'long' | 'short' | 'narrow'
  lang?: string
  timeZone?: string
  hourCycle?: Intl.DateTimeFormatOptions['hourCycle']
  preferAbsoluteTime?: boolean
  second?: Intl.DateTimeFormatOptions['second'] | ''
  minute?: Intl.DateTimeFormatOptions['minute'] | ''
  hour?: Intl.DateTimeFormatOptions['hour'] | ''
  weekday?: Intl.DateTimeFormatOptions['weekday'] | ''
  day?: Intl.DateTimeFormatOptions['day'] | ''
  month?: Intl.DateTimeFormatOptions['month'] | ''
  year?: Intl.DateTimeFormatOptions['year'] | ''
  timeZoneName?: Intl.DateTimeFormatOptions['timeZoneName'] | ''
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

export function getDate(date: Date | null | undefined, datetime: string | undefined) {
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
  RelativeTimeFormatOptions,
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

  // Match the element's DurationFormat ponyfill on every host, even where Intl.DurationFormat exists.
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
    const formatted = formatter.format(value as number)
    return unit === 'months' && style === 'narrow' ? formatted.replace(/(\d+)m$/, '$1mo') : formatted
  })
  const listOptions = {style, type: 'unit'} as const
  const listFormatter = getCachedFormatter(
    `list:${getFormatterCacheKey(locale, listOptions)}`,
    () => new Intl.ListFormat(locale, listOptions),
  )
  return listFormatter.format(parts)
}

export function getFormattedText(props: RelativeTimeFormatOptions, date: Date | undefined, now: number) {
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

export function getTitle(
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
