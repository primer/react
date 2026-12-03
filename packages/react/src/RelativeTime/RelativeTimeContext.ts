import {createContext} from 'react'

export interface RelativeTimeProviderProps {
  /** Request timestamp, serialized unchanged to the client, in milliseconds since the epoch. */
  referenceTime?: number
  lang?: string
  timeZone?: string
  hourCycle?: Intl.DateTimeFormatOptions['hourCycle']
  /** User preference for absolute timestamps. Duration formats remain durations. */
  preferAbsoluteTime?: boolean
  /**
   * Whether timestamps update with the client clock after mount. Defaults to `true`.
   * With `live={false}` and a `referenceTime`, timestamps always format against
   * `referenceTime` and never schedule timers, which keeps tests and stories stable.
   */
  live?: boolean
}

export const RelativeTimeContext = createContext<RelativeTimeProviderProps>({})
