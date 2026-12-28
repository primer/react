import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import Avatar from '../Avatar'
import {ThemeProvider} from '../next/ThemeProvider'
import {ThemeProvider as OriginalThemeProvider} from '../ThemeProvider'
import {implementsClassName} from '../utils/testing'
import classes from './Avatar.module.css'

describe('Avatar', () => {
  implementsClassName(Avatar, classes.Avatar)

  it('inherits modern styling and lets nested providers restore the default', async () => {
    const avatar = <Avatar src="primer.png" alt="Primer" />
    const {rerender} = render(<ThemeProvider>{avatar}</ThemeProvider>)
    const image = page.getByRole('img', {name: 'Primer'})
    const style = () => getComputedStyle(image.element())
    const originalShadow = style().boxShadow
    const originalBackground = style().backgroundColor

    rerender(
      <ThemeProvider appearance="modern">
        <OriginalThemeProvider contextOnly>{avatar}</OriginalThemeProvider>
      </ThemeProvider>,
    )
    await expect.poll(() => style().boxShadow).toContain('inset')
    expect(style().backgroundColor).not.toBe(originalBackground)

    rerender(
      <ThemeProvider appearance="modern">
        <OriginalThemeProvider appearance="legacy">{avatar}</OriginalThemeProvider>
      </ThemeProvider>,
    )
    await expect.element(image).toHaveStyle({boxShadow: originalShadow, backgroundColor: originalBackground})
  })

  it('respects hidden borders in modern appearance', async () => {
    render(
      <ThemeProvider appearance="modern">
        <Avatar src="primer.png" alt="Primer" data-hide-border="" />
      </ThemeProvider>,
    )
    await expect.element(page.getByRole('img', {name: 'Primer'})).toHaveStyle({boxShadow: 'none'})
  })

  describe('Avatar data-component attribute', () => {
    it('renders Avatar with data-component attribute', async () => {
      render(<Avatar src="primer.png" alt="" data-testid="avatar" />)
      const avatar = page.getByTestId('avatar')
      await expect.element(avatar).toHaveAttribute('data-component', 'Avatar')
    })
  })

  it('renders small by default', async () => {
    const size = 20
    render(<Avatar src="primer.png" data-testid="avatar" />)
    const avatar = page.getByTestId('avatar')
    await expect.element(avatar).toHaveAttribute('width', size.toString())
    await expect.element(avatar).toHaveAttribute('height', size.toString())
  })

  it('respects the size prop', async () => {
    render(<Avatar size={40} src="primer.png" alt="github" data-testid="avatar" />)
    const avatar = page.getByTestId('avatar')
    await expect.element(avatar).toHaveAttribute('width', '40')
    await expect.element(avatar).toHaveAttribute('height', '40')
  })

  it('passes through the src prop', async () => {
    render(<Avatar src="primer.png" alt="" data-testid="avatar" />)
    const avatar = page.getByTestId('avatar')
    await expect.element(avatar).toHaveAttribute('src', 'primer.png')
  })

  it('should support the `style` prop without overriding internal styles', async () => {
    render(
      <Avatar
        data-testid="avatar"
        src="primer.png"
        style={{
          background: 'black',
        }}
      />,
    )

    const avatar = page.getByTestId('avatar')

    // Test that both the custom CSS property and the style prop are applied
    await expect.element(avatar).toHaveStyle('--avatarSize-regular: 20px')

    // Check that style attribute contains both the custom property and the background
    const styleAttr = avatar.element().getAttribute('style') || ''
    expect(styleAttr).toContain('--avatarSize-regular: 20px')
    expect(styleAttr).toContain('background: black')
  })
})
