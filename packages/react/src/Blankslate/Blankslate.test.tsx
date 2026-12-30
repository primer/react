import {describe, expect, it, vi} from 'vitest'
import React from 'react'
import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {Blankslate} from '../Blankslate'
import {FeatureFlags} from '../FeatureFlags'
import {Button} from '../Button'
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

  it('preserves root prop placement and forwards its ref to the outer container', async () => {
    const ref = React.createRef<HTMLDivElement>()
    const {container} = render(
      <Blankslate ref={ref} id="empty-state" className="custom-root" style={{width: 400}} data-testid="outer">
        <Blankslate.Title>No results</Blankslate.Title>
      </Blankslate>,
    )
    const inner = container.querySelector<HTMLElement>('[data-component="Blankslate"]')!

    expect(ref.current).toBe(container.firstElementChild)
    await expect.element(ref.current).toHaveAttribute('id', 'empty-state')
    await expect.element(ref.current).toHaveStyle({width: '400px'})
    await expect.element(ref.current).not.toHaveClass('custom-root')
    await expect.element(inner).toHaveClass('custom-root')
    expect(inner.parentElement).toBe(ref.current)
    await expect
      .element(page.getByRole('heading', {name: 'No results'}))
      .toHaveAttribute('data-component', 'Blankslate.Title')
    expect(container.querySelector('[role], [aria-live]')).toBeNull()
  })

  it('preserves Primer-owned part identifiers when ordinary DOM props are spread', async () => {
    const props = {'data-component': 'consumer', 'data-testid': 'part'}
    const {container} = render(
      <Blankslate>
        <Blankslate.Visual {...props}>Visual</Blankslate.Visual>
        <Blankslate.Heading {...props}>No results</Blankslate.Heading>
        <Blankslate.Description {...props}>Try another search.</Blankslate.Description>
        <Blankslate.Actions {...props} />
      </Blankslate>,
    )
    expect(container.querySelector('[data-component="consumer"]')).toBeNull()
    expect(container.querySelectorAll('[data-testid="part"]')).toHaveLength(4)
    await expect
      .element(page.getByRole('heading', {name: 'No results'}))
      .toHaveAttribute('data-component', 'Blankslate.Heading')
  })

  it('customizes native elements and forwards refs to parts rather than action wrappers', async () => {
    const rootRef = React.createRef<HTMLElement>()
    const visualRef = React.createRef<HTMLSpanElement>()
    const titleRef = React.createRef<HTMLHeadingElement>()
    const descriptionRef = React.createRef<HTMLDivElement>()
    const actionsRef = React.createRef<HTMLDivElement>()
    const buttonRef = React.createRef<HTMLButtonElement>()
    const anchorRef = React.createRef<HTMLAnchorElement>()
    const linkButtonRef = React.createRef<HTMLButtonElement>()
    const onClick = vi.fn()

    render(
      <Blankslate as="section" aria-label="Search results" ref={rootRef}>
        <Blankslate.Visual ref={visualRef}>Visual</Blankslate.Visual>
        <Blankslate.Title as="h3" ref={titleRef}>
          No results
        </Blankslate.Title>
        <Blankslate.Description as="div" ref={descriptionRef}>
          <p>Try another search.</p>
        </Blankslate.Description>
        <Blankslate.Actions ref={actionsRef}>
          <Blankslate.PrimaryAction ref={buttonRef}>Search</Blankslate.PrimaryAction>
          <Blankslate.DefaultAction as="a" href="#templates" target="_blank" ref={anchorRef}>
            Browse templates
          </Blankslate.DefaultAction>
          <Blankslate.Link as="button" type="button" onClick={onClick} ref={linkButtonRef}>
            Clear filters
          </Blankslate.Link>
        </Blankslate.Actions>
      </Blankslate>,
    )

    expect(rootRef.current).toBe(page.getByRole('region', {name: 'Search results'}).element())
    expect(visualRef.current?.tagName).toBe('SPAN')
    expect(titleRef.current).toBe(page.getByRole('heading', {level: 3}).element())
    expect(descriptionRef.current?.tagName).toBe('DIV')
    expect(actionsRef.current?.children).toHaveLength(3)
    expect(buttonRef.current).toBe(page.getByRole('button', {name: 'Search', exact: true}).element())
    expect(anchorRef.current).toBe(page.getByRole('link', {name: 'Browse templates'}).element())
    await expect.element(anchorRef.current).toHaveAttribute('target', '_blank')
    await expect.element(anchorRef.current).toHaveAttribute('data-component', 'Button')
    await expect.element(anchorRef.current!.parentElement).toHaveAttribute('data-component', 'Blankslate.DefaultAction')
    await userEvent.click(page.getByRole('button', {name: 'Clear filters'}))
    expect(onClick).toHaveBeenCalledOnce()
    expect(linkButtonRef.current).toBe(page.getByRole('button', {name: 'Clear filters'}).element())
  })

  it('merges render element props and refs without moving the title inside another heading', async () => {
    const partRef = React.createRef<HTMLHeadingElement>()
    const targetRef = vi.fn()
    render(
      <Blankslate>
        <Blankslate.Title
          ref={partRef}
          className="part"
          style={{marginTop: 8, color: 'red'}}
          render={
            <h3 ref={targetRef} className="target" style={{color: 'blue'}}>
              No results
            </h3>
          }
        >
          No results
        </Blankslate.Title>
      </Blankslate>,
    )
    const title = page.getByRole('heading', {name: 'No results', level: 3})
    await expect.element(title).toHaveClass('part', 'target', 'Blankslate-Heading')
    await expect.element(title).toHaveStyle({marginTop: '8px', color: 'rgb(0, 0, 255)'})
    expect(partRef.current).toBe(title.element())
    expect(targetRef).toHaveBeenCalledWith(title.element())
    expect(title.element().querySelector('h2, h3')).toBeNull()
  })

  it('passes effective root state and refs to render callbacks through consumer wrappers', async () => {
    const ref = React.createRef<HTMLDivElement>()
    function Content() {
      return (
        <>
          <Blankslate.Visual render={props => <span {...props}>Visual</span>} />
          <Blankslate.Title>No results</Blankslate.Title>
          <Blankslate.Description
            render={(props, state) => <p {...props} data-size={state.size} data-border={state.border} />}
          >
            Try another search.
          </Blankslate.Description>
          <Blankslate.Actions render={props => <div {...props} />}>
            <Blankslate.PrimaryAction render={props => <button type="button" {...props} />}>
              Search
            </Blankslate.PrimaryAction>
            <Blankslate.DefaultAction render={props => <button type="button" {...props} />}>
              Clear
            </Blankslate.DefaultAction>
            <Blankslate.Link href="#help" render={props => <a {...props}>{props.children}</a>}>
              Help
            </Blankslate.Link>
          </Blankslate.Actions>
        </>
      )
    }

    render(
      <FeatureFlags flags={{primer_react_blankslate_compact_default: true}}>
        <Blankslate border size="small" ref={ref} render={(props, state) => <div {...props} data-size={state.size} />}>
          <Content />
        </Blankslate>
      </FeatureFlags>,
    )

    await expect.element(ref.current).toHaveAttribute('data-size', 'medium')
    await expect.element(page.getByText('Try another search.')).toHaveAttribute('data-size', 'medium')
    await expect.element(page.getByText('Try another search.')).toHaveAttribute('data-border', 'true')
    await expect.element(page.getByRole('button', {name: 'Search', exact: true})).toHaveAttribute('type', 'button')
    await expect.element(page.getByRole('link', {name: 'Help'})).toHaveAttribute('href', '#help')
  })

  it('replaces only the action control and preserves the supplied Primer component identifier', async () => {
    const partRef = React.createRef<HTMLButtonElement>()
    const targetRef = React.createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    const targetClick = vi.fn()
    const {container, rerender} = render(
      <Blankslate>
        <Blankslate.Actions>
          <Blankslate.PrimaryAction
            ref={partRef}
            onClick={onClick}
            render={<Button ref={targetRef} variant="primary" onClick={targetClick} />}
          >
            Create repository
          </Blankslate.PrimaryAction>
        </Blankslate.Actions>
      </Blankslate>,
    )
    const button = page.getByRole('button', {name: 'Create repository'})
    const action = container.querySelector('[data-component="Blankslate.PrimaryAction"]')
    expect(button.element().parentElement).toBe(action)
    expect(partRef.current).toBe(button.element())
    expect(targetRef.current).toBe(button.element())
    await expect.element(button).toHaveAttribute('data-component', 'Button')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(targetClick).toHaveBeenCalledOnce()
    expect(onClick.mock.invocationCallOrder[0]).toBeLessThan(targetClick.mock.invocationCallOrder[0])

    rerender(
      <Blankslate>
        <Blankslate.PrimaryAction disabled onClick={onClick} render={<Button variant="primary" />}>
          Create repository
        </Blankslate.PrimaryAction>
      </Blankslate>,
    )
    await expect.element(button).toBeDisabled()
  })

  it('supports custom link components through as without losing action styling or refs', async () => {
    const RouterLink = React.forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<'a'> & {to: string}>(
      ({to, children, ...props}, ref) => (
        <a {...props} href={to} ref={ref}>
          {children}
        </a>
      ),
    )
    const ref = React.createRef<HTMLAnchorElement>()
    render(
      <Blankslate>
        <Blankslate.Actions>
          <Blankslate.PrimaryAction as={RouterLink} to="#new" ref={ref}>
            Create a page
          </Blankslate.PrimaryAction>
          <Blankslate.DefaultAction as={RouterLink} to="#templates">
            Browse templates
          </Blankslate.DefaultAction>
          <Blankslate.Link as={RouterLink} to="#help">
            Help
          </Blankslate.Link>
        </Blankslate.Actions>
      </Blankslate>,
    )
    expect(ref.current).toBe(page.getByRole('link', {name: 'Create a page'}).element())
    await expect.element(ref.current).toHaveAttribute('href', '#new')
    await expect.element(ref.current).toHaveAttribute('data-variant', 'primary')
    await expect.element(page.getByRole('link', {name: 'Browse templates'})).toHaveAttribute('data-variant', 'default')
    await expect.element(page.getByRole('link', {name: 'Help'})).toHaveAttribute('href', '#help')
    await expect.element(page.getByRole('link', {name: 'Help'})).toHaveAttribute('data-component', 'Link')
  })

  it('does not call a render target handler when the part handler prevents default', async () => {
    const targetClick = vi.fn()
    render(
      <Blankslate>
        <Blankslate.DefaultAction onClick={event => event.preventDefault()} render={<Button onClick={targetClick} />}>
          Clear filters
        </Blankslate.DefaultAction>
      </Blankslate>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Clear filters'}))
    expect(targetClick).not.toHaveBeenCalled()
  })

  it('rejects conflicting rendering options and targets that cannot receive props or refs', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        // @ts-expect-error Verify the runtime guard for callers without TypeScript.
        <Blankslate as="section" render={<div />} />,
      ),
    ).toThrow('Blankslate accepts either `as` or `render`, not both.')
    expect(() => render(<Blankslate.Link render={<>Help</>} />)).toThrow(
      'Blankslate.Link needs an element that accepts props and a ref.',
    )
    spy.mockRestore()
  })

  it('keeps an empty href as a button and forwards its ref when the shorthand target changes', async () => {
    const ref = React.createRef<HTMLButtonElement | HTMLAnchorElement>()
    const renderAction = (href: string) => (
      <Blankslate>
        <Blankslate.PrimaryAction href={href} ref={ref}>
          Create a page
        </Blankslate.PrimaryAction>
      </Blankslate>
    )
    const {rerender} = render(renderAction(''))
    expect(ref.current).toBe(page.getByRole('button', {name: 'Create a page'}).element())
    rerender(renderAction('#new'))
    expect(ref.current).toBe(page.getByRole('link', {name: 'Create a page'}).element())
    await expect.element(ref.current).toHaveAttribute('href', '#new')
  })

  it.each(['Link', 'SecondaryAction'] as const)('forwards native anchor props and refs through %s', async name => {
    const Component = Blankslate[name]
    const ref = React.createRef<HTMLAnchorElement>()
    const onClick = vi.fn(event => event.preventDefault())
    render(
      <Blankslate>
        <Component href="#help" ref={ref} className="custom-link" target="_blank" rel="noreferrer" onClick={onClick}>
          Help
        </Component>
      </Blankslate>,
    )
    const link = page.getByRole('link', {name: 'Help'})
    expect(ref.current).toBe(link.element())
    await expect.element(link).toHaveClass('custom-link')
    await expect.element(link).toHaveAttribute('target', '_blank')
    await expect.element(link).toHaveAttribute('rel', 'noreferrer')
    await expect.element(link).toHaveAttribute('data-component', 'Link')
    await expect.element(link.element().parentElement).toHaveAttribute('data-component', 'Blankslate.SecondaryAction')
    await userEvent.click(link)
    expect(onClick).toHaveBeenCalledOnce()
  })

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
