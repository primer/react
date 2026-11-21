import {render, screen} from '@testing-library/react'
import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {Anchor, Root, Target} from './AnchorPosition'
import {Popover, Root as PopoverRoot, Trigger} from './Popover'

describe('AnchorPosition', () => {
  it('connects the anchor and target with a generated CSS anchor name', () => {
    render(
      <Root>
        <Anchor data-testid="anchor">Anchor</Anchor>
        <Target data-testid="target">Target</Target>
      </Root>,
    )

    const anchorName = screen.getByTestId('anchor').style.getPropertyValue('--anchor-position-name')

    expect(anchorName).toMatch(/^--anchor-position-/)
    expect(screen.getByTestId('target').style.getPropertyValue('--anchor-position-name')).toBe(anchorName)
  })

  it('uses a custom CSS anchor name', () => {
    render(
      <Root anchorName="--custom-anchor">
        <Anchor data-testid="anchor">Anchor</Anchor>
        <Target data-testid="target">Target</Target>
      </Root>,
    )

    expect(screen.getByTestId('anchor').style.getPropertyValue('--anchor-position-name')).toBe('--custom-anchor')
    expect(screen.getByTestId('target').style.getPropertyValue('--anchor-position-name')).toBe('--custom-anchor')
  })

  it('applies positioning options to the target', () => {
    render(
      <Root>
        <Anchor>Anchor</Anchor>
        <Target alignment="end" data-testid="target" fallbackStrategy="opposite-side" gap={12} placement="above">
          Target
        </Target>
      </Root>,
    )

    const target = screen.getByTestId('target')

    expect(target).toHaveAttribute('data-alignment', 'end')
    expect(target).toHaveAttribute('data-fallback-strategy', 'opposite-side')
    expect(target).toHaveAttribute('data-placement', 'above')
    expect(target.style.getPropertyValue('--anchor-position-gap')).toBe('12px')
  })

  it('forwards props and refs to custom anchor and target elements', () => {
    const anchorRef = createRef<HTMLButtonElement>()
    const targetRef = createRef<HTMLElement>()

    render(
      <Root>
        <Anchor className="custom-anchor" ref={anchorRef} render={<button type="button">Anchor</button>} />
        <Target aria-label="Target" className="custom-target" ref={targetRef} render={<section>Target</section>} />
      </Root>,
    )

    const anchor = screen.getByRole('button', {name: 'Anchor'})
    const target = screen.getByRole('region', {name: 'Target'})

    expect(anchor).toHaveClass('custom-anchor')
    expect(target).toHaveClass('custom-target')
    expect(anchorRef.current).toBe(anchor)
    expect(targetRef.current).toBe(target)
  })

  it('positions an open popover relative to its trigger', async () => {
    render(
      <PopoverRoot>
        <Root>
          <Anchor render={<Trigger>Toggle popover</Trigger>} />
          <Target gap={12} render={<Popover data-testid="popover">Popover content</Popover>} />
        </Root>
      </PopoverRoot>,
    )

    const trigger = page.getByRole('button', {name: 'Toggle popover', exact: true})
    const popover = page.getByTestId('popover')

    await expect.element(popover).not.toBeVisible()
    await userEvent.click(trigger)
    await expect.element(popover).toBeVisible()
    await expect
      .poll(() => {
        return popover.element().getBoundingClientRect().top - trigger.element().getBoundingClientRect().bottom
      })
      .toBeCloseTo(12)
  })

  it('throws when Anchor or Target are rendered outside Root', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      expect(() => render(<Anchor>Anchor</Anchor>)).toThrow(
        'AnchorPosition components must be used within AnchorPosition.Root',
      )
      expect(() => render(<Target>Target</Target>)).toThrow(
        'AnchorPosition components must be used within AnchorPosition.Root',
      )
    } finally {
      consoleError.mockRestore()
    }
  })
})
