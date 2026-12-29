import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import Avatar from '../Avatar'
import {ThemeProvider} from '../next/ThemeProvider'
import {implementsClassName} from '../utils/testing'
import classes from './Avatar.module.css'

describe('Avatar', () => {
  implementsClassName(Avatar, classes.Avatar)

  it.each(['legacy', 'modern'] as const)('can hide the default border in %s appearance', async appearance => {
    const example = (hideBorder?: boolean) => (
      <ThemeProvider appearance={appearance}>
        <Avatar src="primer.png" alt="Primer" hideBorder={hideBorder} />
      </ThemeProvider>
    )
    const {rerender} = render(example())
    const avatar = page.getByRole('img', {name: 'Primer'})
    const noBorder = {boxShadow: 'none', outlineStyle: 'none'}
    await expect.element(avatar).not.toHaveStyle(noBorder)
    rerender(example(true))
    await expect.element(avatar).toHaveStyle(noBorder)
    rerender(example(false))
    await expect.element(avatar).not.toHaveStyle(noBorder)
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

  it('allows inline width and height to override the default size', async () => {
    render(<Avatar src="primer.png" alt="Primer" style={{width: 16, height: 16}} />)

    const avatar = page.getByRole('img', {name: 'Primer'})
    await expect.element(avatar).toHaveStyle({width: '16px', height: '16px'})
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
