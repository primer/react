import {createContext} from 'react'

export interface RelativeTimeProviderProps {
  /** Request timestamp, serialized unchanged to the client, in milliseconds since the epoch. */
  referenceTime?: number
  lang?: string
  timeZone?: string
  /** User preference for absolute timestamps. Duration formats remain durations. */
  preferAbsoluteTime?: boolean
}

export const RelativeTimeContext = createContext<RelativeTimeProviderProps>({})
