import {useMemo, type PropsWithChildren} from 'react'
import {RelativeTimeContext, type RelativeTimeProviderProps} from './RelativeTimeContext'

export type {RelativeTimeProviderProps} from './RelativeTimeContext'

/** Shares a reference time and live-update preference with descendant timestamps. */
export function RelativeTimeProvider({children, referenceTime, live}: PropsWithChildren<RelativeTimeProviderProps>) {
  const value = useMemo(() => ({referenceTime, live}), [referenceTime, live])
  return <RelativeTimeContext.Provider value={value}>{children}</RelativeTimeContext.Provider>
}
