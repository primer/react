import {useMemo, type PropsWithChildren} from 'react'
import {RelativeTimeContext, type RelativeTimeProviderProps} from './RelativeTimeContext'

export type {RelativeTimeProviderProps} from './RelativeTimeContext'

/** Shared, request-scoped formatting inputs for server rendering and hydration. */
export function RelativeTimeProvider({
  children,
  referenceTime,
  lang,
  timeZone,
  hourCycle,
  preferAbsoluteTime,
}: PropsWithChildren<RelativeTimeProviderProps>) {
  const value = useMemo(
    () => ({referenceTime, lang, timeZone, hourCycle, preferAbsoluteTime}),
    [referenceTime, lang, timeZone, hourCycle, preferAbsoluteTime],
  )
  return <RelativeTimeContext.Provider value={value}>{children}</RelativeTimeContext.Provider>
}
