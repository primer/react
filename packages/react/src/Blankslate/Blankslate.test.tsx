import {describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {Blankslate} from '../Blankslate'
import {FeatureFlags} from '../FeatureFlags'
import {implementsClassName} from '../utils/testing'
import classes from './Blankslate.module.css'

function getCSSStyleRules(): Array<CSSStyleRule> {
  return Array.from(document.styleSheets).flatMap(sheet => {
    return Array.from(sheet.cssRules).flatMap(rule => {
      if (rule instanceof CSSStyleRule) {
        return [rule]
      }

      if ('cssRules' in rule) {
        return Array.from(rule.cssRules as CSSRuleList).filter((nestedRule): nestedRule is CSSStyleRule => {
          return nestedRule instanceof CSSStyleRule
        })
      }

      return []
    })
  })
}

function getSizePadding(size: 'small' | 'medium' | 'large', compactDefault = false) {
  const rule = getCSSStyleRules().find(cssRule => {
    return (
      cssRule.selectorText.includes(`.${classes.Blankslate}`) &&
      cssRule.selectorText.includes(`data-size="${size}"`) &&
      cssRule.selectorText.includes('data-compact-default') === compactDefault &&
      !cssRule.selectorText.includes('data-spacious')
    )
  })

  return rule?.style.getPropertyValue('--blankslate-padding').trim()
}

describe('Blankslate', () => {
  implementsClassName(Blankslate, classes.Blankslate)

  it('should render with border when border is true', async () => {
    const {container} = render(<Blankslate border>Test content</Blankslate>)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Blankslate"]'))
      .toHaveAttribute('data-border', '')
  })

  it('should render with narrow style when narrow is true', async () => {
    const {container} = render(<Blankslate narrow>Test content</Blankslate>)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Blankslate"]'))
      .toHaveAttribute('data-narrow', '')
  })

  it('should render with spacious style when spacious is true', async () => {
    const {container} = render(<Blankslate spacious>Test content</Blankslate>)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Blankslate"]'))
      .toHaveAttribute('data-spacious', '')
  })

  it('sets reduced padding for small size variant', () => {
    render(<Blankslate>Test content</Blankslate>)

    expect(getSizePadding('small')).toMatch(/^var\(--base-size-16/)
  })

  it('keeps the existing size scale when the compact default feature is disabled', async () => {
    render(<Blankslate size="small">Test content</Blankslate>)
    const blankslate = page.getByText('Test content', {exact: true})

    await expect.element(blankslate).toHaveAttribute('data-size', 'small')
    await expect.element(blankslate).not.toHaveAttribute('data-compact-default')
  })

  it('uses the compact default size scale when the feature is enabled', async () => {
    render(
      <FeatureFlags flags={{primer_react_blankslate_compact_default: true}}>
        <Blankslate>Test content</Blankslate>
      </FeatureFlags>,
    )
    const blankslate = page.getByText('Test content', {exact: true})

    await expect.element(blankslate).toHaveAttribute('data-size', 'medium')
    await expect.element(blankslate).toHaveAttribute('data-compact-default', '')
    expect(getSizePadding('medium', true)).toMatch(/^var\(--base-size-16/)
    expect(getSizePadding('large', true)).toMatch(/^var\(--base-size-32/)
  })

  it('maps the legacy small size to the compact default size when the feature is enabled', async () => {
    render(
      <FeatureFlags flags={{primer_react_blankslate_compact_default: true}}>
        <Blankslate size="small">Test content</Blankslate>
      </FeatureFlags>,
    )
    const blankslate = page.getByText('Test content', {exact: true})

    await expect.element(blankslate).toHaveAttribute('data-size', 'medium')
  })

  it('renders data-component attributes', async () => {
    const {container} = render(
      <Blankslate>
        <Blankslate.Visual>
          <svg aria-hidden="true" data-testid="test-icon" />
        </Blankslate.Visual>
        <Blankslate.Heading>Test Heading</Blankslate.Heading>
        <Blankslate.Description>Test description</Blankslate.Description>
        <Blankslate.PrimaryAction>Primary action</Blankslate.PrimaryAction>
        <Blankslate.SecondaryAction href="https://example.com">Secondary action</Blankslate.SecondaryAction>
      </Blankslate>,
    )

    await expect.element(container.querySelector<HTMLElement>('[data-component="Blankslate"]')).toBeInTheDocument()

    await expect
      .element(
        container.querySelector<HTMLElement>('[data-component="Blankslate"] [data-component="Blankslate.Visual"]'),
      )
      .toBeInTheDocument()
    await expect
      .element(
        container.querySelector<HTMLElement>('[data-component="Blankslate"] [data-component="Blankslate.Heading"]'),
      )
      .toBeInTheDocument()
    await expect
      .element(
        container.querySelector<HTMLElement>('[data-component="Blankslate"] [data-component="Blankslate.Description"]'),
      )
      .toBeInTheDocument()
    await expect
      .element(
        container.querySelector<HTMLElement>(
          '[data-component="Blankslate"] [data-component="Blankslate.PrimaryAction"]',
        ),
      )
      .toBeInTheDocument()
    await expect
      .element(
        container.querySelector<HTMLElement>(
          '[data-component="Blankslate"] [data-component="Blankslate.SecondaryAction"]',
        ),
      )
      .toBeInTheDocument()
  })

  describe('Blankslate.Visual', () => {
    it('should render a visual element', async () => {
      render(
        <Blankslate>
          <Blankslate.Visual>
            <svg aria-hidden="true" data-testid="test-icon" />
          </Blankslate.Visual>
        </Blankslate>,
      )
      await expect.element(page.getByTestId('test-icon')).toBeInTheDocument()
    })
  })

  describe('Blankslate.Heading', () => {
    it('should render a heading with h2 by default', async () => {
      render(
        <Blankslate>
          <Blankslate.Heading>Test Heading</Blankslate.Heading>
        </Blankslate>,
      )
      await expect.element(page.getByRole('heading', {level: 2, name: 'Test Heading'})).toBeInTheDocument()
      await expect.element(page.getByRole('heading', {level: 2})).toHaveClass('Blankslate-Heading')
    })

    it('should render with a custom heading level', async () => {
      render(
        <Blankslate>
          <Blankslate.Heading as="h3">Test Heading</Blankslate.Heading>
        </Blankslate>,
      )
      await expect.element(page.getByRole('heading', {level: 3, name: 'Test Heading'})).toBeInTheDocument()
    })
  })

  describe('Blankslate.Description', () => {
    it('should render a description', async () => {
      render(
        <Blankslate>
          <Blankslate.Description>Test description</Blankslate.Description>
        </Blankslate>,
      )
      await expect.element(page.getByText('Test description')).toBeInTheDocument()
    })
  })

  describe('Blankslate.PrimaryAction', () => {
    it('should render a primary action button', async () => {
      render(
        <Blankslate>
          <Blankslate.PrimaryAction>Primary action</Blankslate.PrimaryAction>
        </Blankslate>,
      )
      await expect.element(page.getByRole('button', {name: 'Primary action'})).toBeInTheDocument()
    })

    it('uses the default button size when the compact default feature is enabled', async () => {
      render(
        <FeatureFlags flags={{primer_react_blankslate_compact_default: true}}>
          <Blankslate size="small">
            <Blankslate.PrimaryAction>Primary action</Blankslate.PrimaryAction>
          </Blankslate>
        </FeatureFlags>,
      )

      await expect
        .element(page.getByRole('button', {name: 'Primary action', exact: true}))
        .toHaveAttribute('data-size', 'medium')
    })

    it('keeps the small button size when the compact default feature is disabled', async () => {
      render(
        <Blankslate size="small">
          <Blankslate.PrimaryAction>Primary action</Blankslate.PrimaryAction>
        </Blankslate>,
      )

      await expect
        .element(page.getByRole('button', {name: 'Primary action', exact: true}))
        .toHaveAttribute('data-size', 'small')
    })

    it('should handle click events on the button', async () => {
      const onClick = vi.fn()
      render(
        <Blankslate>
          <Blankslate.PrimaryAction onClick={onClick}>Primary action</Blankslate.PrimaryAction>
        </Blankslate>,
      )

      await userEvent.click(page.getByRole('button', {name: 'Primary action'}))
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('should render as an anchor when href is provided', async () => {
      render(
        <Blankslate>
          <Blankslate.PrimaryAction href="https://example.com">Primary action</Blankslate.PrimaryAction>
        </Blankslate>,
      )
      const link = page.getByRole('link', {name: 'Primary action'})
      await expect.element(link).toBeInTheDocument()
      await expect.element(link).toHaveAttribute('href', 'https://example.com')
    })
  })

  describe('Blankslate.Link', () => {
    it.each(['Link', 'SecondaryAction'] as const)('renders a text link through %s', async name => {
      const Component = Blankslate[name]
      render(
        <Blankslate>
          <Component href="https://example.com">Learn more</Component>
        </Blankslate>,
      )
      const link = page.getByRole('link', {name: 'Learn more'})
      await expect.element(link).toBeInTheDocument()
      await expect.element(link).toHaveAttribute('href', 'https://example.com')
    })

    describe('Blankslate.DefaultAction', () => {
      it('renders a default-styled anchor when href is provided', async () => {
        render(
          <Blankslate>
            <Blankslate.DefaultAction href="https://example.com">Browse templates</Blankslate.DefaultAction>
          </Blankslate>,
        )
        const link = page.getByRole('link', {name: 'Browse templates'})

        await expect.element(link).toHaveAttribute('href', 'https://example.com')
        await expect.element(link).toHaveAttribute('data-variant', 'default')
      })

      it('supports a default button on its own and forwards button props', async () => {
        const onClick = vi.fn()
        const {rerender} = render(
          <Blankslate>
            <Blankslate.DefaultAction onClick={onClick}>Clear filters</Blankslate.DefaultAction>
          </Blankslate>,
        )
        const button = page.getByRole('button', {name: 'Clear filters'})

        await expect.element(button).toHaveAttribute('data-variant', 'default')
        await userEvent.click(button)
        expect(onClick).toHaveBeenCalledOnce()

        rerender(
          <Blankslate>
            <Blankslate.DefaultAction disabled onClick={onClick}>
              Clear filters
            </Blankslate.DefaultAction>
          </Blankslate>,
        )
        await expect.element(button).toBeDisabled()
      })

      it.each([false, true])('matches primary button sizing with compact default %s', async compactDefault => {
        render(
          <FeatureFlags flags={{primer_react_blankslate_compact_default: compactDefault}}>
            <Blankslate size="small">
              <Blankslate.Actions>
                <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
                <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
              </Blankslate.Actions>
            </Blankslate>
          </FeatureFlags>,
        )

        await expect
          .element(page.getByRole('button', {name: 'Skip for now'}))
          .toHaveAttribute('data-size', compactDefault ? 'medium' : 'small')
      })
    })

    describe('action layout', () => {
      implementsClassName(Blankslate.Actions, classes.Actions)

      it('keeps existing direct-child primary and secondary actions centered and stacked', () => {
        const {container} = render(
          <Blankslate>
            <Blankslate.Heading>Empty state</Blankslate.Heading>
            <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
            <Blankslate.SecondaryAction href="#">Learn more</Blankslate.SecondaryAction>
          </Blankslate>,
        )
        const root = container.querySelector<HTMLElement>('[data-component="Blankslate"]')!.getBoundingClientRect()
        const button = page.getByRole('button', {name: 'Get started'}).element().getBoundingClientRect()
        const link = page.getByRole('link', {name: 'Learn more'}).element().getBoundingClientRect()

        expect(button.left + button.width / 2).toBeCloseTo(root.left + root.width / 2, 0)
        expect(link.left + link.width / 2).toBeCloseTo(root.left + root.width / 2, 0)
        expect(link.top).toBeGreaterThan(button.bottom)
      })

      it('does not add spacing for an empty Actions container', () => {
        const {container, rerender} = render(
          <Blankslate>
            <Blankslate.Heading>Empty state</Blankslate.Heading>
          </Blankslate>,
        )
        const before = container.querySelector<HTMLElement>('[data-component="Blankslate"]')!.getBoundingClientRect()

        rerender(
          <Blankslate>
            <Blankslate.Heading>Empty state</Blankslate.Heading>
            <Blankslate.Actions>{false}</Blankslate.Actions>
          </Blankslate>,
        )

        expect(
          container.querySelector<HTMLElement>('[data-component="Blankslate"]')!.getBoundingClientRect().height,
        ).toBe(before.height)
      })

      it.each(['small', 'medium', 'large'] as const)(
        'uses group spacing for %s actions with the compact default',
        size => {
          const {container} = render(
            <FeatureFlags flags={{primer_react_blankslate_compact_default: true}}>
              <Blankslate size={size}>
                <Blankslate.Heading>Empty state</Blankslate.Heading>
                <Blankslate.Actions>
                  <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
                  <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
                  <Blankslate.Link href="#">Learn more</Blankslate.Link>
                </Blankslate.Actions>
              </Blankslate>
            </FeatureFlags>,
          )
          const group = container.querySelector<HTMLElement>('[data-component="Blankslate.Actions"]')!

          for (const action of group.children) {
            expect(getComputedStyle(action).marginBlockStart).toBe('0px')
            expect(getComputedStyle(action).marginBlockEnd).toBe('0px')
          }

          const primary = page.getByRole('button', {name: 'Get started'}).element().getBoundingClientRect()
          const defaultAction = page.getByRole('button', {name: 'Skip for now'}).element().getBoundingClientRect()
          expect(defaultAction.top).toBe(primary.top)
          expect(
            group.lastElementChild!.getBoundingClientRect().top -
              group.firstElementChild!.getBoundingClientRect().bottom,
          ).toBe(16)
        },
      )

      it('keeps the visual on its own centered row without a heading or description', () => {
        const {container} = render(
          <div style={{width: 900}}>
            <Blankslate size="small">
              <Blankslate.Visual>
                <svg width="32" height="32" aria-hidden="true" />
              </Blankslate.Visual>
              <Blankslate.Actions>
                <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
                <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
              </Blankslate.Actions>
            </Blankslate>
          </div>,
        )
        const visual = container.querySelector('svg')!.getBoundingClientRect()
        const root = container.querySelector<HTMLElement>('[data-component="Blankslate"]')!.getBoundingClientRect()
        const primary = page.getByRole('button', {name: 'Get started'}).element().getBoundingClientRect()

        expect(visual.width).toBe(24)
        expect(visual.left + visual.width / 2).toBeCloseTo(root.left + root.width / 2, 0)
        expect(primary.top).toBeGreaterThan(visual.bottom)
      })

      it.each(['fragment', 'component'])('lays out actions rendered through a %s', wrapper => {
        function Actions() {
          return (
            <>
              <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
              <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
              <Blankslate.Link href="#">Learn more</Blankslate.Link>
            </>
          )
        }

        render(
          <Blankslate>
            <Blankslate.Heading>Empty state</Blankslate.Heading>
            <Blankslate.Actions>
              {wrapper === 'component' ? (
                <Actions />
              ) : (
                <>
                  <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
                  <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
                  <Blankslate.Link href="#">Learn more</Blankslate.Link>
                </>
              )}
            </Blankslate.Actions>
          </Blankslate>,
        )

        const primary = page.getByRole('button', {name: 'Get started'}).element().getBoundingClientRect()
        const defaultAction = page.getByRole('button', {name: 'Skip for now'}).element().getBoundingClientRect()
        const link = page.getByRole('link', {name: 'Learn more'}).element().getBoundingClientRect()

        expect(defaultAction.top).toBe(primary.top)
        expect(defaultAction.left).toBeGreaterThan(primary.right)
        expect(link.top).toBeGreaterThan(primary.bottom)
      })

      it.each([
        {primary: false, default: false, link: false},
        {primary: false, default: false, link: true},
        {primary: true, default: false, link: false},
        {primary: false, default: true, link: false},
        {primary: true, default: true, link: false},
        {primary: true, default: false, link: true},
        {primary: false, default: true, link: true},
        {primary: true, default: true, link: true},
      ])('supports the combination %j', async combination => {
        const {container} = render(
          <Blankslate>
            <Blankslate.Heading>Empty state</Blankslate.Heading>
            <Blankslate.Description>Choose what to do next.</Blankslate.Description>
            <Blankslate.Actions>
              {combination.primary && <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>}
              {combination.default && <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>}
              {combination.link && <Blankslate.Link href="#">Learn more</Blankslate.Link>}
            </Blankslate.Actions>
          </Blankslate>,
        )

        const buttons = container.querySelectorAll('button')
        expect(buttons).toHaveLength(Number(combination.primary) + Number(combination.default))
        await expect.element(page.getByRole('heading', {name: 'Empty state'})).toBeVisible()

        for (const button of buttons) {
          const bounds = button.getBoundingClientRect()
          const blankslate = container.querySelector<HTMLElement>('[data-component="Blankslate"]')!
          const rootBounds = blankslate.getBoundingClientRect()

          if (buttons.length === 1) {
            expect(bounds.left + bounds.width / 2).toBeCloseTo(rootBounds.left + rootBounds.width / 2, 0)
          } else {
            expect(bounds.top).toBe(buttons[0].getBoundingClientRect().top)
          }

          if (combination.link) {
            expect(page.getByRole('link', {name: 'Learn more'}).element().getBoundingClientRect().top).toBeGreaterThan(
              bounds.bottom,
            )
          }
        }

        if (combination.link) {
          const link = page.getByRole('link', {name: 'Learn more'})
          const linkBounds = link.element().getBoundingClientRect()
          const rootBounds = container
            .querySelector<HTMLElement>('[data-component="Blankslate"]')!
            .getBoundingClientRect()

          await expect.element(link).toBeVisible()
          expect(linkBounds.left + linkBounds.width / 2).toBeCloseTo(rootBounds.left + rootBounds.width / 2, 0)
        }
      })

      it('wraps buttons in narrow containers without overflowing', () => {
        const {container} = render(
          <div style={{width: 240}}>
            <Blankslate>
              <Blankslate.Actions>
                <Blankslate.PrimaryAction>Create repository</Blankslate.PrimaryAction>
                <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
              </Blankslate.Actions>
            </Blankslate>
          </div>,
        )
        const primary = page.getByRole('button', {name: 'Create repository'}).element().getBoundingClientRect()
        const secondary = page.getByRole('button', {name: 'Skip for now'}).element().getBoundingClientRect()

        expect(secondary.top).toBeGreaterThan(primary.bottom)
        expect(secondary.top - primary.bottom).toBe(8)
        expect(container.firstElementChild!.scrollWidth).toBeLessThanOrEqual(240)
      })

      it('groups both styled anchors above the independent text link', async () => {
        render(
          <Blankslate>
            <Blankslate.Actions>
              <Blankslate.PrimaryAction href="#create">Create repository</Blankslate.PrimaryAction>
              <Blankslate.DefaultAction href="#templates">Browse templates</Blankslate.DefaultAction>
              <Blankslate.Link href="#docs">Learn more</Blankslate.Link>
            </Blankslate.Actions>
          </Blankslate>,
        )
        const primary = page.getByRole('link', {name: 'Create repository'}).element().getBoundingClientRect()
        const defaultAction = page.getByRole('link', {name: 'Browse templates'}).element().getBoundingClientRect()
        const link = page.getByRole('link', {name: 'Learn more'}).element().getBoundingClientRect()

        expect(defaultAction.top).toBe(primary.top)
        expect(defaultAction.left).toBeGreaterThan(primary.right)
        expect(link.top).toBeGreaterThan(primary.bottom)
        await expect.element(page.getByRole('link', {name: 'Learn more'})).not.toHaveAttribute('data-variant')
      })

      it('preserves custom content and repeated button actions', async () => {
        render(
          <Blankslate>
            <Blankslate.Actions>
              <Blankslate.DefaultAction>First action</Blankslate.DefaultAction>
              <Blankslate.DefaultAction>Second action</Blankslate.DefaultAction>
              <p>Custom content</p>
              <Blankslate.PrimaryAction>Third action</Blankslate.PrimaryAction>
            </Blankslate.Actions>
          </Blankslate>,
        )

        await expect.element(page.getByRole('button', {name: 'First action'})).toBeVisible()
        await expect.element(page.getByRole('button', {name: 'Second action'})).toBeVisible()
        await expect.element(page.getByText('Custom content')).toBeVisible()
        await expect.element(page.getByRole('button', {name: 'Third action'})).toBeVisible()
      })

      it('keeps focus on the primary button when the default action is added', async () => {
        const {rerender} = render(
          <Blankslate>
            <Blankslate.Actions>
              <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
            </Blankslate.Actions>
          </Blankslate>,
        )
        const primary = page.getByRole('button', {name: 'Get started'})
        await userEvent.click(primary)

        rerender(
          <Blankslate>
            <Blankslate.Actions>
              <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>
              <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
            </Blankslate.Actions>
          </Blankslate>,
        )

        await expect.element(primary).toHaveFocus()
      })
    })
  })
})
