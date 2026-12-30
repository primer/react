import React from 'react'
import {AppearanceContext} from '../AppearanceContext'
import {ThemeContext} from '../../ThemeContext'
import type {ThemeProviderProps} from '../../ThemeProvider'
import type {ThemeProviderValue} from '../hooks/useThemeProvider'

export const ThemeProviderBase: React.FC<
  React.PropsWithChildren<Pick<ThemeProviderProps, 'appearance' | 'contextOnly'> & {value: ThemeProviderValue}>
> = ({children, appearance, contextOnly, value}) => {
  const inheritedAppearance = React.useContext(AppearanceContext)
  if (contextOnly) {
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  }

  return (
    <ThemeContext.Provider value={value}>
      <div
        data-component="ThemeProvider"
        data-appearance={appearance}
        data-color-mode={value.colorMode === 'auto' ? 'auto' : value.colorScheme.includes('dark') ? 'dark' : 'light'}
        data-light-theme={value.dayScheme}
        data-dark-theme={value.nightScheme}
      >
        <AppearanceContext.Provider value={appearance ?? inheritedAppearance}>{children}</AppearanceContext.Provider>
      </div>
    </ThemeContext.Provider>
  )
}
