import {createContext} from 'react'

export const UnderlineNavContext = createContext<{
  loadingCounters: boolean
  menuOpen: boolean
}>({
  loadingCounters: false,
  menuOpen: false,
})
