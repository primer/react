import {createContext} from 'react'
import type {ThemeProviderProps} from '../ThemeProvider'

export const AppearanceContext = createContext<ThemeProviderProps['appearance']>(undefined)
