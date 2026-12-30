import {act, render, renderHook} from '@testing-library/react'
import {page} from 'vitest/browser'
import React from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {useTheme as useRootTheme} from '../../useTheme'
import {ThemeProvider, useTheme} from '../../next'

describe('next ThemeProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses the initial system scheme when media queries cannot listen for changes', () => {
    vi.stubGlobal('matchMedia', () => ({matches: true}))

    const {result} = renderHook(useTheme, {
      wrapper: ({children}) => (
        <ThemeProvider colorMode="auto" contextOnly>
          {children}
        </ThemeProvider>
      ),
    })

    expect(result.current.colorScheme).toBe('dark')
  })

  it('skips listeners that cannot be removed in the default mode', () => {
    const addEventListener = vi.fn()
    vi.stubGlobal('matchMedia', () => ({matches: true, addEventListener}))

    const {result, unmount} = renderHook(useTheme, {wrapper: ThemeProvider})

    expect(result.current.colorScheme).toBe('light')
    unmount()
    expect(addEventListener).not.toHaveBeenCalled()
  })

  it('follows system changes in auto mode and unsubscribes on unmount', () => {
    const media = Object.assign(new EventTarget(), {matches: false})
    const add = vi.spyOn(media, 'addEventListener')
    const remove = vi.spyOn(media, 'removeEventListener')
    vi.stubGlobal('matchMedia', () => media)

    const {result, unmount} = renderHook(useTheme, {
      wrapper: ({children}) => <ThemeProvider colorMode="auto">{children}</ThemeProvider>,
    })
    expect(result.current.colorScheme).toBe('light')

    act(() => {
      media.matches = true
      media.dispatchEvent(new Event('change'))
    })
    expect(result.current.colorScheme).toBe('dark')

    unmount()
    expect(remove).toHaveBeenCalledWith('change', add.mock.calls[0][1])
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
