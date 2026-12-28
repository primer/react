import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import React from 'react'
import {describe, expect, it} from 'vitest'
import Avatar from '../../Avatar'
import {ThemeProvider as RootThemeProvider} from '../../ThemeProvider'
import {useTheme as useRootTheme} from '../../useTheme'
import {ThemeProvider, useTheme} from '../../next'

describe('next ThemeProvider', () => {
  it('inherits modern styling and lets nested providers restore the default', async () => {
    const avatar = <Avatar src="primer.png" alt="Primer" />
    const {rerender} = render(<ThemeProvider>{avatar}</ThemeProvider>)
    const image = page.getByRole('img', {name: 'Primer'})
    const style = () => getComputedStyle(image.element())
    const originalShadow = style().boxShadow
    const originalBackground = style().backgroundColor

    rerender(
      <ThemeProvider appearance="modern">
        <RootThemeProvider>{avatar}</RootThemeProvider>
      </ThemeProvider>,
    )
    await expect.poll(() => style().boxShadow).toContain('inset')
    expect(style().backgroundColor).not.toBe(originalBackground)

    rerender(
      <ThemeProvider appearance="modern">
        <RootThemeProvider appearance="legacy">{avatar}</RootThemeProvider>
      </ThemeProvider>,
    )
    await expect.element(image).toHaveStyle({boxShadow: originalShadow, backgroundColor: originalBackground})
  })

  it('shares useTheme and ThemeContext with the root entrypoint', async () => {
    expect(useTheme).toBe(useRootTheme)

    function RootConsumer() {
      const {colorScheme} = useRootTheme()
      return <span data-testid="root-consumer">{colorScheme}</span>
    }

    render(
      <ThemeProvider colorMode="night">
        <RootConsumer />
      </ThemeProvider>,
    )

    await expect.element(page.getByTestId('root-consumer')).toHaveTextContent('dark')
  })

  it('provides CSS color scheme state without legacy JavaScript theme values', async () => {
    function Consumer() {
      const {colorScheme, theme, resolvedColorScheme} = useTheme()
      return (
        <span data-testid="theme">
          {colorScheme}-{String(theme === undefined && resolvedColorScheme === undefined)}
        </span>
      )
    }

    render(
      <ThemeProvider colorMode="night">
        <Consumer />
      </ThemeProvider>,
    )

    await expect.element(page.getByTestId('theme')).toHaveTextContent('dark-true')
  })
})
