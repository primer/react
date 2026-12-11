import type React from 'react'
import {ThemeProviderBase} from '../ThemeProviderBase/ThemeProviderBase'
import {useThemeProvider} from '../hooks/useThemeProvider'
import type {ThemeProviderProps} from '../ThemeProvider'

export const ThemeProvider: React.FC<React.PropsWithChildren<ThemeProviderProps>> = ({children, ...props}) => {
  const {value} = useThemeProvider(props)

  return (
    <ThemeProviderBase contextOnly={props.contextOnly} value={value}>
      {children}
    </ThemeProviderBase>
  )
}

export default ThemeProvider
