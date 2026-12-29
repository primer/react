import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import React from 'react'
import {describe, expect, it} from 'vitest'
import Avatar from '../../Avatar'
import Portal from '../../Portal'
import {ThemeProvider as RootThemeProvider} from '../../ThemeProvider'
import {useTheme as useRootTheme} from '../../useTheme'
import {ThemeProvider, useTheme} from '../../next'

describe('next ThemeProvider', () => {
  it('keeps sibling portals independent when a nested appearance changes', async () => {
    const example = (appearance?: 'legacy' | 'modern') => (
      <ThemeProvider appearance="modern">
        <Portal>
          <Avatar src="primer.png" alt="Outer" />
        </Portal>
        <RootThemeProvider appearance={appearance}>
          <ThemeProvider contextOnly>
            <Portal>
              <Avatar src="primer.png" alt="Inner" />
            </Portal>
          </ThemeProvider>
        </RootThemeProvider>
      </ThemeProvider>
    )
    const {rerender} = render(example('legacy'))
    const outer = page.getByRole('img', {name: 'Outer'})
    const inner = page.getByRole('img', {name: 'Inner'})
    await expect.element(outer).toHaveStyle({outlineStyle: 'solid'})
    await expect.element(inner).toHaveStyle({outlineStyle: 'none'})

    rerender(example())
    await expect.element(inner).toHaveStyle({outlineStyle: 'solid'})
    await expect.element(outer).toHaveStyle({outlineStyle: 'solid'})
  })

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
    await expect.element(image).toHaveStyle({boxShadow: 'none', outlineStyle: 'solid', outlineOffset: '-1px'})
    expect(style().backgroundColor).not.toBe(originalBackground)

    rerender(
      <ThemeProvider appearance="modern">
        <RootThemeProvider appearance="legacy">{avatar}</RootThemeProvider>
      </ThemeProvider>,
    )
    await expect
      .element(image)
      .toHaveStyle({boxShadow: originalShadow, backgroundColor: originalBackground, outlineStyle: 'none'})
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
