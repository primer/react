import {createContext} from 'react'

export interface RelativeTimeProviderProps {
  /** Time to format against, in milliseconds since the epoch. */
  referenceTime?: number
  /**
   * Whether timestamps update with the client clock. Defaults to `true`.
   * Pass `false` with `referenceTime` to always format against `referenceTime` without
   * timers, for example in tests and stories.
   */
  live?: boolean
}

export const RelativeTimeContext = createContext<RelativeTimeProviderProps>({})
