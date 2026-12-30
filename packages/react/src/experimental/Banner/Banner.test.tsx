import {describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import React from 'react'
import {page, userEvent} from 'vitest/browser'
import {Banner as StableBanner} from '../../index'
import {Banner, FeatureFlags} from '..'
import {implementsClassName} from '../../utils/testing'
import classes from './Banner.module.css'
import buttonClasses from '../../Button/ButtonBase.module.css'

describe('Banner', () => {
  implementsClassName(props => <Banner title="test" {...props} />, classes.Banner)

  it.each([
    [false, 320, 'default'],
    [true, 320, 'default'],
    [false, 700, 'default'],
    [true, 700, 'default'],
    [false, 320, 'stacked'],
    [true, 320, 'stacked'],
    [false, 700, 'inline'],
    [true, 700, 'inline'],
  ] as const)('wraps long content with parts flag %s, width %i, and %s actions', (enabled, width, actionsLayout) => {
    const word = 'averylongbranchname'.repeat(12)
    render(
      <FeatureFlags flags={{primer_react_banner_parts: enabled}}>
        <div style={{width}}>
          <StableBanner
            title={word}
            description={<a href="#details">{word}</a>}
            onDismiss={() => {}}
            actionsLayout={actionsLayout}
          />
        </div>
      </FeatureFlags>,
    )

    const banner = page.getByRole('region').element()
    const title = page.getByRole('heading').element()
    const description = page.getByRole('link', {name: word}).element()
    expect(banner.scrollWidth).toBeLessThanOrEqual(banner.clientWidth)
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth)
    expect(description.getBoundingClientRect().right).toBeLessThanOrEqual(banner.getBoundingClientRect().right)
  })

  it.each([false, true])('keeps actions inside the stable banner with parts flag %s', enabled => {
    render(
      <FeatureFlags flags={{primer_react_banner_parts: enabled}}>
        <div style={{width: 518}}>
          <StableBanner
            title="Protect your branches"
            description="Users now have to turn on two-factor authentication to change a protected branch."
            primaryAction={<StableBanner.PrimaryAction>Add branch ruleset</StableBanner.PrimaryAction>}
            secondaryAction={
              <StableBanner.SecondaryAction>Add classic branch protection rule</StableBanner.SecondaryAction>
            }
          />
        </div>
      </FeatureFlags>,
    )

    const banner = page.getByRole('region', {name: 'Protect your branches'}).element()
    const primary = page.getByRole('button', {name: 'Add branch ruleset'}).element()
    const secondary = page.getByRole('button', {name: 'Add classic branch protection rule'}).element()
    expect(banner.scrollWidth).toBeLessThanOrEqual(banner.clientWidth)
    expect(primary.getBoundingClientRect().right).toBeLessThanOrEqual(banner.getBoundingClientRect().right)
    expect(secondary.getBoundingClientRect().right).toBeLessThanOrEqual(banner.getBoundingClientRect().right)
  })

  it.each([false, true])('uses matching stable subcomponents with the parts flag set to %s', async enabled => {
    const rootRef = React.createRef<HTMLElement>()
    const actionRef = React.createRef<HTMLAnchorElement>()
    const onAction = vi.fn()
    render(
      <FeatureFlags flags={{primer_react_banner_parts: enabled}}>
        <StableBanner
          ref={rootRef}
          hideTitle
          leadingVisual={null}
          primaryAction={
            <StableBanner.PrimaryAction as="a" href="#settings" ref={actionRef} onClick={onAction}>
              Settings
            </StableBanner.PrimaryAction>
          }
          secondaryAction={<StableBanner.SecondaryAction>Later</StableBanner.SecondaryAction>}
        >
          <StableBanner.Title as="h3">Account notice</StableBanner.Title>
          <StableBanner.Description>Review your settings.</StableBanner.Description>
        </StableBanner>
      </FeatureFlags>,
    )
    const region = page.getByRole('region', {name: 'Account notice'})
    const title = page.getByRole('heading', {name: 'Account notice'})
    await expect.element(region).toBeInTheDocument()
    expect(region.element()).toBe(rootRef.current)
    expect(region.element().getAttribute('aria-labelledby')).toBe(title.element().id)
    expect(title.element().tagName).toBe('H3')
    const link = page.getByRole('link', {name: 'Settings'})
    expect(link.element()).toBe(actionRef.current)
    await userEvent.click(link)
    expect(onAction).toHaveBeenCalledOnce()
    expect(region.element().querySelector('[data-component="Banner.Icon"]') === null).toBe(enabled)
  })

  it('keeps the stable default legacy while experimental Banner bypasses a disabled flag', async () => {
    render(
      <>
        <StableBanner title="Legacy notice" leadingVisual={null} />
        <FeatureFlags flags={{primer_react_banner_parts: false}}>
          <Banner title="Experimental notice" leadingVisual={null} />
          <Banner.Root>
            <Banner.Title>Composed notice</Banner.Title>
          </Banner.Root>
        </FeatureFlags>
      </>,
    )
    const legacy = page.getByRole('region', {name: 'Legacy notice'}).element()
    expect(legacy.querySelector('[data-component="Banner.Icon"]')).not.toBeNull()
    const experimental = page.getByRole('region', {name: 'Experimental notice'}).element()
    expect(experimental.querySelector('[data-component="Banner.Icon"]')).toBeNull()
    await expect
      .element(page.getByRole('region', {name: 'Composed notice'}))
      .toHaveAttribute('data-component', 'Banner.Root')
  })

  it.each([false, true])(
    'keeps the stable title wired when a nested provider sets the parts flag to %s',
    async enabled => {
      render(
        <FeatureFlags flags={{primer_react_banner_parts: !enabled}}>
          <StableBanner>
            <FeatureFlags flags={{primer_react_banner_parts: enabled}}>
              <StableBanner.Title>Account notice</StableBanner.Title>
            </FeatureFlags>
          </StableBanner>
        </FeatureFlags>,
      )
      const region = page.getByRole('region', {name: 'Account notice'})
      const title = page.getByRole('heading', {name: 'Account notice'})
      await expect.element(region).toHaveAttribute('aria-labelledby', title.element().id)
    },
  )

  it.each(['critical', 'info', 'success', 'upsell', 'warning'] as const)(
    'omits an explicitly disabled visual for %s without leaving an empty grid column',
    async variant => {
      const {container, rerender} = render(
        <Banner variant={variant} title="Account notice" leadingVisual={null} onDismiss={() => {}} />,
      )
      expect(container.querySelector('[data-component="Banner.Icon"]')).toBeNull()
      const root = page.getByRole('region', {name: 'Account notice'}).element()
      const close = page.getByRole('button', {name: 'Dismiss banner'}).element()
      expect(close.getBoundingClientRect().right).toBeLessThanOrEqual(root.getBoundingClientRect().right)
      const content = container.querySelector(`.${classes.BannerContainer}`)!
      const style = getComputedStyle(root)
      expect(content.getBoundingClientRect().left - root.getBoundingClientRect().left).toBeCloseTo(
        parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
      )
      expect(content.getBoundingClientRect().width).toBeGreaterThan(close.getBoundingClientRect().width)
      rerender(<Banner variant={variant} title="Account notice" leadingVisual={false} />)
      expect(container.querySelector('[data-component="Banner.Icon"]')).toBeNull()
      rerender(<Banner variant={variant} title="Account notice" leadingVisual={undefined} />)
      expect(container.querySelector('[data-component="Banner.Icon"] svg')).toBeInTheDocument()
    },
  )

  it.each([false, true])('preserves the legacy hidden-visual grid with dismissible=%s', dismissible => {
    const props = {
      title: 'Account notice',
      description: 'Review your account settings.',
      hideTitle: true,
      onDismiss: dismissible ? () => {} : undefined,
      primaryAction: (
        <Banner.PrimaryAction as="a" href="/settings">
          Continue
        </Banner.PrimaryAction>
      ),
    }
    const {container} = render(
      <div style={{width: 800}}>
        <style>{`
          .legacy-hidden-visual [data-component='Banner'] { grid-template-columns: 1fr auto; }
          .legacy-hidden-visual [data-component='Banner.Icon'] { display: none; }
        `}</style>
        <div className="legacy-hidden-visual">
          <Banner {...props} />
          <Banner {...props} leadingVisual={null} />
        </div>
        <Banner {...props} leadingVisual={null} />
      </div>,
    )
    const [legacy, transitional, native] = container.querySelectorAll<HTMLElement>('[data-component="Banner"]')
    const contentBounds = (root: HTMLElement) => {
      const rootRect = root.getBoundingClientRect()
      const contentRect = root.querySelector<HTMLElement>(`.${classes.BannerContainer}`)!.getBoundingClientRect()
      const dismiss = root.querySelector<HTMLElement>('[data-component="IconButton"]')
      return {
        left: contentRect.left - rootRect.left,
        width: contentRect.width,
        height: rootRect.height,
        dismissRight: dismiss ? rootRect.right - dismiss.getBoundingClientRect().right : null,
      }
    }
    expect(contentBounds(legacy)).toEqual(contentBounds(native))
    expect(contentBounds(transitional)).toEqual(contentBounds(native))
  })

  it('composes wrapped parts with generated title wiring and one copy of each action', async () => {
    function Content() {
      return (
        <Banner.Container>
          <Banner.Content>
            <Banner.Title>Account notice</Banner.Title>
            <Banner.Description>Additional information</Banner.Description>
          </Banner.Content>
          <Banner.Actions>
            <Banner.PrimaryAction>Continue</Banner.PrimaryAction>
          </Banner.Actions>
        </Banner.Container>
      )
    }
    const {container} = render(
      <Banner.Root>
        <Content />
      </Banner.Root>,
    )
    const region = page.getByRole('region', {name: 'Account notice'})
    await expect.element(region).toHaveAttribute('aria-labelledby', page.getByRole('heading').element().id)
    expect(container.querySelector('[data-component="Banner.Icon"]')).toBeNull()
    expect(container.querySelectorAll('button')).toHaveLength(1)
  })

  it.each([900, 288])('preserves configured hidden-title action layout at %dpx', async width => {
    const viewport = {width: window.innerWidth, height: window.innerHeight}
    await page.viewport(width, 800)
    try {
      const {container} = render(
        <>
          <Banner
            title="Account notice"
            description="Review your account settings."
            hideTitle
            leadingVisual={null}
            onDismiss={() => {}}
            primaryAction={<Banner.PrimaryAction>Continue</Banner.PrimaryAction>}
            secondaryAction={<Banner.SecondaryAction>Later</Banner.SecondaryAction>}
          />
          <Banner.Root hideTitle hasActions onDismiss={() => {}}>
            <Banner.Container>
              <Banner.Content>
                <Banner.Title>Account notice</Banner.Title>
                <Banner.Description>Review your account settings.</Banner.Description>
              </Banner.Content>
              <Banner.Actions
                primaryAction={<Banner.PrimaryAction>Continue</Banner.PrimaryAction>}
                secondaryAction={<Banner.SecondaryAction>Later</Banner.SecondaryAction>}
              />
            </Banner.Container>
            <Banner.Close />
          </Banner.Root>
        </>,
      )
      const configured = container.querySelector<HTMLElement>('[data-component="Banner"]')!
      const composed = container.querySelector<HTMLElement>('[data-component="Banner.Root"]')!
      expect(composed).toHaveAccessibleName('Account notice')
      expect(composed.getBoundingClientRect().height).toBe(configured.getBoundingClientRect().height)
      for (const selector of ['Banner.Description', 'Banner.PrimaryAction', 'Banner.SecondaryAction']) {
        const getRelativeTop = (root: HTMLElement) => {
          const element = Array.from(root.querySelectorAll<HTMLElement>(`[data-component="${selector}"]`)).find(node =>
            node.checkVisibility(),
          )!
          return element.getBoundingClientRect().top - root.getBoundingClientRect().top
        }
        expect(getRelativeTop(composed)).toBe(getRelativeTop(configured))
      }
    } finally {
      await page.viewport(viewport.width, viewport.height)
    }
  })

  it('updates hidden-title and action state through wrapped parts', async () => {
    function Title() {
      return <Banner.Title>Account notice</Banner.Title>
    }
    const {rerender} = render(
      <Banner.Root hideTitle hasActions>
        <Banner.Content>
          <Title />
        </Banner.Content>
      </Banner.Root>,
    )
    const region = page.getByRole('region', {name: 'Account notice'})
    const heading = page.getByRole('heading', {name: 'Account notice'})
    await expect.element(region).toHaveAttribute('data-title-hidden')
    await expect.element(region).toHaveAttribute('data-has-actions')
    expect(heading.element().getBoundingClientRect().width).toBeLessThanOrEqual(1)
    rerender(
      <Banner.Root>
        <Banner.Content>
          <Title />
        </Banner.Content>
      </Banner.Root>,
    )
    await expect.element(region).not.toHaveAttribute('data-title-hidden')
    await expect.element(region).not.toHaveAttribute('data-has-actions')
    expect(heading.element().getBoundingClientRect().width).toBeGreaterThan(1)
  })

  it('warns when a custom Banner.Title id is not referenced by Banner.Root', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const {rerender} = render(
      <Banner.Root aria-labelledby="custom-title">
        <Banner.Title id="custom-title">Account notice</Banner.Title>
      </Banner.Root>,
    )
    await expect.element(page.getByRole('region', {name: 'Account notice'})).toBeInTheDocument()
    expect(warn).not.toHaveBeenCalled()

    rerender(
      <Banner.Root>
        <Banner.Title id="other-title">Account notice</Banner.Title>
      </Banner.Root>,
    )
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('The id "other-title" on <Banner.Title>'))
    warn.mockRestore()
  })

  it('marks configured action groups for styling without wrapping authored children', () => {
    const {container, rerender} = render(
      <Banner.Root aria-label="Account notice" hasActions>
        <Banner.Actions
          className="campaign-actions"
          primaryAction={<Banner.PrimaryAction>Continue</Banner.PrimaryAction>}
        />
      </Banner.Root>,
    )
    expect(container.querySelectorAll('.campaign-actions [data-component="Banner.ActionGroup"]')).toHaveLength(2)
    rerender(
      <Banner.Root aria-label="Account notice" hasActions>
        <Banner.Actions className="campaign-actions">
          <Banner.PrimaryAction>Continue</Banner.PrimaryAction>
        </Banner.Actions>
      </Banner.Root>,
    )
    expect(container.querySelector('[data-component="Banner.ActionGroup"]')).toBeNull()
    expect(container.querySelectorAll('button')).toHaveLength(1)
  })

  it('supports custom visuals for all variants in the parts API', async () => {
    render(
      <Banner.Root variant="critical">
        <Banner.Visual aria-hidden={false}>Custom visual</Banner.Visual>
        <Banner.Content>
          <Banner.Title>Notice</Banner.Title>
        </Banner.Content>
      </Banner.Root>,
    )
    await expect.element(page.getByText('Custom visual')).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps configured custom visuals exposed and the banner out of the tab order', async () => {
    render(
      <Banner
        title="Account notice"
        tabIndex={0}
        leadingVisual={<img alt="Copilot" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />}
      />,
    )
    await expect.element(page.getByRole('img', {name: 'Copilot'})).toBeInTheDocument()
    await expect.element(page.getByRole('region', {name: 'Account notice'})).toHaveAttribute('tabindex', '-1')
  })

  it('retains configured body typography when Content is used without Container', () => {
    const description = (
      <>
        Review your settings. <a href="#settings">Open settings</a>
      </>
    )
    const {container} = render(
      <div style={{fontSize: 16}}>
        <Banner title="Account notice" description={description} />
        <Banner.Root>
          <Banner.Content>
            <Banner.Title>Account notice</Banner.Title>
            <Banner.Description>{description}</Banner.Description>
          </Banner.Content>
        </Banner.Root>
      </div>,
    )
    const links = container.querySelectorAll('a')
    expect(getComputedStyle(links[1]).fontSize).toBe(getComputedStyle(links[0]).fontSize)
    expect(getComputedStyle(links[1]).lineHeight).toBe(getComputedStyle(links[0]).lineHeight)
  })

  it.each(['configured', 'composed', 'as', 'render'])(
    'preserves the %s dismiss tooltip on hover and keyboard focus',
    async api => {
      render(
        api === 'configured' ? (
          <Banner title="Notice" onDismiss={() => {}} />
        ) : (
          <Banner.Root aria-label="Notice">
            {api === 'render' ? (
              <Banner.Close render={<button type="button" />} />
            ) : (
              <Banner.Close as={api === 'as' ? 'button' : undefined} />
            )}
          </Banner.Root>
        ),
      )
      const button = page.getByRole('button', {name: 'Dismiss banner', exact: true})
      if (api !== 'render') expect(button.element()).toHaveClass(buttonClasses.ButtonBase, buttonClasses.IconButton)
      const tooltip = page.getByText('Dismiss banner', {exact: true})
      await userEvent.hover(button)
      await expect.element(tooltip).toBeVisible()
      await userEvent.unhover(button)
      await expect.element(tooltip).not.toBeVisible()
      await userEvent.tab()
      expect(button.element()).toHaveFocus()
      await expect.element(tooltip).toBeVisible()
      expect(button.element()).toHaveAttribute('aria-labelledby', tooltip.element().id)
    },
  )

  it.each(['element', 'callback', 'component', 'as'])(
    'skips the Close tooltip when a custom %s target names or disables itself',
    async form => {
      function renderClose(buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement>) {
        if (form === 'element') return <Banner.Close render={<button type="button" {...buttonProps} />} />
        if (form === 'callback') {
          return <Banner.Close render={props => <button {...props} type="button" {...buttonProps} />} />
        }
        const CustomButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
          (props, ref) => <button {...props} type="button" {...buttonProps} ref={ref} />,
        )
        return form === 'as' ? <Banner.Close as={CustomButton} /> : <Banner.Close render={<CustomButton />} />
      }

      render(
        <Banner.Root aria-label="Notice">
          {renderClose({'aria-label': 'Hide notice'})}
          {renderClose({disabled: true})}
        </Banner.Root>,
      )
      const named = page.getByRole('button', {name: 'Hide notice', exact: true})
      await expect.element(named).not.toHaveAttribute('aria-labelledby')
      expect(page.getByRole('button', {name: 'Dismiss banner', exact: true}).element()).toBeDisabled()
      expect(document.querySelector('[popover]')).toBeNull()
    },
  )

  it('calls the existing dismissal notification before consumer click handlers using the keyboard', async () => {
    const calls: string[] = []
    render(
      <Banner.Root onDismiss={() => calls.push('dismiss')}>
        <Banner.Content>
          <Banner.Title>Notice</Banner.Title>
        </Banner.Content>
        <Banner.Close onClick={() => calls.push('click')} />
      </Banner.Root>,
    )
    await userEvent.tab()
    await expect.element(page.getByRole('button', {name: 'Dismiss banner'})).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(calls).toEqual(['dismiss', 'click'])
    await expect.element(page.getByRole('region', {name: 'Notice'})).toBeInTheDocument()
  })

  it('preserves an explicitly labelled Close instead of replacing its accessible name with the default tooltip', () => {
    render(
      <Banner.Root aria-label="Notice">
        <span id="dismiss-label">Close notice</span>
        <Banner.Close aria-labelledby="dismiss-label" />
      </Banner.Root>,
    )
    expect(page.getByRole('button', {name: 'Close notice', exact: true}).element()).toHaveAttribute(
      'aria-labelledby',
      'dismiss-label',
    )
  })

  it('keeps the Close selector on a component render element', async () => {
    const CustomButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
      (props, ref) => <button type="button" {...props} ref={ref} />,
    )
    render(
      <Banner.Root aria-label="Notice">
        <Banner.Close render={<CustomButton />} />
      </Banner.Root>,
    )
    await expect
      .element(page.getByRole('button', {name: 'Dismiss banner'}))
      .toHaveAttribute('data-component', 'Banner.Close')
  })

  it('forwards native name props on Close and action render targets', async () => {
    render(
      <Banner.Root aria-label="Notice">
        <Banner.Close name="dismiss" render={<button type="button" />} />
        <Banner.PrimaryAction name="primary" render={<button type="button" />}>
          Primary
        </Banner.PrimaryAction>
      </Banner.Root>,
    )
    const close = page.getByRole('button', {name: 'Dismiss banner'})
    await expect.element(close).toHaveAttribute('name', 'dismiss')
    await expect.element(close).toHaveAttribute('data-component', 'Banner.Close')
    await expect.element(page.getByRole('button', {name: 'Primary'})).toHaveAttribute('name', 'primary')
  })

  it('does not submit a surrounding form from action render targets', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Banner.Root aria-label="Notice">
          {/* eslint-disable-next-line react/button-has-type -- Banner supplies the default type */}
          <Banner.PrimaryAction render={props => <button {...props} />}>Primary</Banner.PrimaryAction>
          {/* eslint-disable-next-line react/button-has-type -- Banner supplies the default type */}
          <Banner.SecondaryAction render={<button />}>Secondary</Banner.SecondaryAction>
        </Banner.Root>
      </form>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Primary'}))
    await userEvent.click(page.getByRole('button', {name: 'Secondary'}))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('renders consumer children instead of the default icon in a Close render target', async () => {
    render(
      <Banner.Root aria-label="Notice">
        <Banner.Close render={<button type="button" />}>Hide</Banner.Close>
      </Banner.Root>,
    )
    const close = page.getByRole('button', {name: 'Dismiss banner'})
    await expect.element(close).toHaveTextContent('Hide')
    expect(close.element().querySelector('svg')).toBeNull()
  })

  it('rejects an explicit null render on Close and action parts', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const invalid = null as unknown as React.ReactElement
    expect(() =>
      render(
        <Banner.Root aria-label="Notice">
          <Banner.Close render={invalid} />
        </Banner.Root>,
      ),
    ).toThrow('Banner.Close `render` must be a React element or a render function.')
    expect(() =>
      render(
        <Banner.Root aria-label="Notice">
          <Banner.SecondaryAction render={invalid}>Secondary</Banner.SecondaryAction>
        </Banner.Root>,
      ),
    ).toThrow('Banner.SecondaryAction `render` must be a React element or a render function.')
    spy.mockRestore()
  })

  it('supports as and render on the configured API', async () => {
    const ref = React.createRef<HTMLDivElement>()
    const {rerender} = render(<Banner as="div" role="region" ref={ref} title="Notice" />)
    expect(ref.current?.tagName).toBe('DIV')
    rerender(<Banner title="Notice" render={<article data-testid="custom-banner" />} />)
    await expect.element(page.getByTestId('custom-banner')).toHaveAccessibleName('Notice')
  })

  it('preserves configured consumer data-component precedence', async () => {
    render(<Banner title="Notice" data-component="ProductNotice" leadingVisual={null} onDismiss={() => {}} />)
    const banner = page.getByRole('region', {name: 'Notice'})
    await expect.element(banner).toHaveAttribute('data-component', 'ProductNotice')
    const root = banner.element()
    const content = root.querySelector<HTMLElement>(`.${classes.BannerContainer}`)!
    const style = getComputedStyle(root)
    expect(content.getBoundingClientRect().left - root.getBoundingClientRect().left).toBeCloseTo(
      parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
    )
  })

  it('accepts an accessible name supplied by the root render target', async () => {
    render(<Banner.Root render={<section aria-label="Custom notice" />} />)
    await expect.element(page.getByRole('region', {name: 'Custom notice'})).toBeInTheDocument()
  })

  it('should render as a region element', async () => {
    render(<Banner title="test" />)
    await expect.element(page.getByRole('region', {name: 'test'})).toBeInTheDocument()
    await expect.element(page.getByRole('heading', {name: 'test'})).toBeInTheDocument()
  })

  it('renders data-component attributes', async () => {
    const {container} = render(
      <Banner
        title="test"
        description="test-description"
        primaryAction={<Banner.PrimaryAction>test primary action</Banner.PrimaryAction>}
        secondaryAction={<Banner.SecondaryAction>test secondary action</Banner.SecondaryAction>}
        onDismiss={() => {}}
      />,
    )

    await expect.element(container.querySelector<HTMLElement>('[data-component="Banner"]')).toBeInTheDocument()
    await expect.element(container.querySelector<HTMLElement>('[data-component="Banner.Icon"]')).toBeInTheDocument()
    await expect.element(container.querySelector<HTMLElement>('[data-component="Banner.Content"]')).toBeInTheDocument()
    await expect.element(container.querySelector<HTMLElement>('[data-component="Banner.Actions"]')).toBeInTheDocument()

    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner.PrimaryAction"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner.SecondaryAction"]'))
      .toBeInTheDocument()

    await expect.element(container.querySelector<HTMLElement>('[data-component="Banner.Title"]')).toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner.Description"]'))
      .toBeInTheDocument()
  })

  it('renders Banner dismiss IconButton with data-component attribute', async () => {
    const {container} = render(<Banner title="test" onDismiss={() => {}} />)

    const dismissButton = container.querySelector<HTMLElement>(
      '[data-component="Banner"] [data-component="IconButton"]',
    )
    await expect.element(dismissButton).toBeInTheDocument()
  })

  it('should label the landmark element with the title by default', async () => {
    render(<Banner title="My Banner Title" />)
    const region = page.getByRole('region', {name: 'My Banner Title'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
    await expect.element(region).not.toHaveAttribute('aria-label')
  })

  it('renders and uses a zero title as the accessible name', async () => {
    render(<Banner title={0} />)
    await expect.element(page.getByRole('heading', {name: '0'})).toBeVisible()
    await expect.element(page.getByRole('region', {name: '0'})).toBeVisible()
  })

  it('should use aria-labelledby to reference the title for the critical variant', async () => {
    render(<Banner title="Critical Issue" variant="critical" />)
    const region = page.getByRole('region', {name: 'Critical Issue'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
  })

  it('should use aria-labelledby to reference the title for the info variant', async () => {
    render(<Banner title="Information" variant="info" />)
    const region = page.getByRole('region', {name: 'Information'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
  })

  it('should use aria-labelledby to reference the title for the success variant', async () => {
    render(<Banner title="Success Message" variant="success" />)
    const region = page.getByRole('region', {name: 'Success Message'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
  })

  it('should use aria-labelledby to reference the title for the upsell variant', async () => {
    render(<Banner title="Recommendation" variant="upsell" />)
    const region = page.getByRole('region', {name: 'Recommendation'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
  })

  it('should use aria-labelledby to reference the title for the warning variant', async () => {
    render(<Banner title="Warning" variant="warning" />)
    const region = page.getByRole('region', {name: 'Warning'})
    await expect.element(region).toHaveAttribute('aria-labelledby')
  })

  it('should support the `aria-label` prop to override the default label for the landmark', async () => {
    render(<Banner aria-label="Test" title="test" variant="warning" />)
    await expect.element(page.getByRole('region')).toHaveAttribute('aria-label', 'Test')
  })

  it('should prefer aria-labelledby over aria-label and not set both', async () => {
    render(
      <Banner aria-label="Override" aria-labelledby="my-banner-title">
        <Banner.Title id="my-banner-title">Explicit Banner Title</Banner.Title>
      </Banner>,
    )

    const region = page.getByRole('region', {name: 'Explicit Banner Title'})
    await expect.element(region).toHaveAttribute('aria-labelledby', 'my-banner-title')
    await expect.element(region).not.toHaveAttribute('aria-label')
  })

  it('should only set aria-label when aria-labelledby is not provided', async () => {
    render(<Banner aria-label="Custom Label" title="test" />)
    const region = page.getByRole('region')
    await expect.element(region).toHaveAttribute('aria-label', 'Custom Label')
    await expect.element(region).not.toHaveAttribute('aria-labelledby')
  })

  it('should use aria-labelledby to reference Banner.Title when provided as a child', async () => {
    render(
      <Banner>
        <Banner.Title>Custom Title Component</Banner.Title>
      </Banner>,
    )
    const region = page.getByRole('region', {name: 'Custom Title Component'})
    const heading = page.getByRole('heading', {name: 'Custom Title Component'})
    await expect.element(region).toHaveAttribute('aria-labelledby', heading.element().id)
    await expect.element(heading).toHaveAttribute('id')
    await expect.element(region).not.toHaveAttribute('aria-label')
  })

  it('should use aria-labelledby to reference Banner.Title with custom id', async () => {
    render(
      <Banner aria-labelledby="custom-title-id">
        <Banner.Title id="custom-title-id">Title with Custom ID</Banner.Title>
      </Banner>,
    )
    const region = page.getByRole('region', {name: 'Title with Custom ID'})
    await expect.element(region).toHaveAttribute('aria-labelledby', 'custom-title-id')
    await expect.element(page.getByRole('heading')).toHaveAttribute('id', 'custom-title-id')
  })

  it('should default the title to a h2', async () => {
    render(<Banner title="test" />)
    await expect.element(page.getByRole('heading', {level: 2})).toBeInTheDocument()
    expect(page.getByRole('heading', {level: 2}).element()).toEqual(page.getByText('test', {exact: true}).element())
  })

  it('should throw an error if no title is provided', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => {
      render(<Banner />)
    }).toThrowErrorMatchingSnapshot()
    spy.mockRestore()
  })

  it('should rendering a description with the `description` prop', async () => {
    render(<Banner title="test" description="test-description" />)
    await expect.element(page.getByText('test-description')).toBeInTheDocument()
    await expect
      .element(page.getByRole('region', {name: 'test'}))
      .toContainElement(page.getByText('test-description').element())
  })

  it('should support a primary action', async () => {
    const onClick = vi.fn()
    render(
      <Banner
        title="test"
        description="test-description"
        primaryAction={<Banner.PrimaryAction onClick={onClick}>test primary action</Banner.PrimaryAction>}
      />,
    )

    expect(page.getByRole('button', {name: 'test primary action', includeHidden: true}).elements()).toHaveLength(2)

    await userEvent.click(page.getByRole('button', {name: 'test primary action'}))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should support a secondary action', async () => {
    const onClick = vi.fn()
    render(
      <Banner
        title="test"
        description="test-description"
        secondaryAction={<Banner.SecondaryAction onClick={onClick}>test secondary action</Banner.SecondaryAction>}
      />,
    )

    expect(page.getByRole('button', {name: 'test secondary action', includeHidden: true}).elements()).toHaveLength(2)

    await userEvent.click(page.getByRole('button', {name: 'test secondary action'}))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should support primary action and secondary action', async () => {
    render(
      <Banner
        title="test"
        description="test-description"
        primaryAction={<Banner.PrimaryAction>test primary action</Banner.PrimaryAction>}
        secondaryAction={<Banner.SecondaryAction>test secondary action</Banner.SecondaryAction>}
      />,
    )

    expect(page.getByRole('button', {name: 'test primary action', includeHidden: true}).elements()).toHaveLength(2)
    expect(page.getByRole('button', {name: 'test secondary action', includeHidden: true}).elements()).toHaveLength(2)
  })

  it('should call `onDismiss` when the dismiss button is activated', async () => {
    const onDismiss = vi.fn()
    render(<Banner title="test" description="test-description" onDismiss={onDismiss} />)

    await userEvent.click(page.getByRole('button', {name: 'Dismiss banner'}))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    await expect.element(page.getByRole('button', {name: 'Dismiss banner'})).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    expect(onDismiss).toHaveBeenCalledTimes(2)

    await userEvent.keyboard(' ')
    expect(onDismiss).toHaveBeenCalledTimes(3)
  })

  it.each(['critical', 'info', 'success', 'upsell', 'warning'] as const)(
    'should support onDismiss for the %s variant',
    async variant => {
      const onDismiss = vi.fn()
      render(<Banner title="test" description="test-description" onDismiss={onDismiss} variant={variant} />)
      await expect.element(page.getByRole('button', {name: 'Dismiss banner'})).toBeInTheDocument()
    },
  )

  it('should pass extra props onto the container element', async () => {
    const {container} = render(<Banner title="test" data-testid="test" />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .toHaveAttribute('data-testid', 'test')
  })

  it('should support a custom icon for info and upsell variants', async () => {
    const CustomIcon = vi.fn(() => <svg data-testid="icon" aria-hidden="true" />)
    const {rerender} = render(
      <Banner title="test" description="test-description" variant="info" icon={<CustomIcon />} />,
    )
    await expect.element(page.getByTestId('icon')).toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="upsell" icon={<CustomIcon />} />)
    await expect.element(page.getByTestId('icon')).toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="critical" icon={<CustomIcon />} />)
    await expect.element(page.getByTestId('icon')).not.toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="success" icon={<CustomIcon />} />)
    await expect.element(page.getByTestId('icon')).not.toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="warning" icon={<CustomIcon />} />)
    await expect.element(page.getByTestId('icon')).not.toBeInTheDocument()
  })

  it('should support a custom leadingVisual for info and upsell variants', async () => {
    const CustomIcon = vi.fn(() => <svg data-testid="leading-visual" aria-hidden="true" />)
    const {rerender} = render(
      <Banner title="test" description="test-description" variant="info" leadingVisual={<CustomIcon />} />,
    )
    await expect.element(page.getByTestId('leading-visual')).toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="upsell" leadingVisual={<CustomIcon />} />)
    await expect.element(page.getByTestId('leading-visual')).toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="critical" leadingVisual={<CustomIcon />} />)
    await expect.element(page.getByTestId('leading-visual')).not.toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="success" leadingVisual={<CustomIcon />} />)
    await expect.element(page.getByTestId('leading-visual')).not.toBeInTheDocument()

    rerender(<Banner title="test" description="test-description" variant="warning" leadingVisual={<CustomIcon />} />)
    await expect.element(page.getByTestId('leading-visual')).not.toBeInTheDocument()
  })

  it('should prefer leadingVisual over icon when both are provided', async () => {
    const LeadingVisualIcon = () => <svg data-testid="leading-visual" aria-hidden="true" />
    const DeprecatedIcon = () => <svg data-testid="deprecated-icon" aria-hidden="true" />
    render(
      <Banner
        title="test"
        description="test-description"
        variant="info"
        leadingVisual={<LeadingVisualIcon />}
        icon={<DeprecatedIcon />}
      />,
    )
    await expect.element(page.getByTestId('leading-visual')).toBeInTheDocument()
    await expect.element(page.getByTestId('deprecated-icon')).not.toBeInTheDocument()
  })

  it('should render data-actions-layout attribute with inline value', async () => {
    const {container} = render(<Banner title="test" actionsLayout="inline" />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .toHaveAttribute('data-actions-layout', 'inline')
  })

  it('should render data-actions-layout attribute with stacked value', async () => {
    const {container} = render(<Banner title="test" actionsLayout="stacked" />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .toHaveAttribute('data-actions-layout', 'stacked')
  })

  it('should render data-actions-layout attribute with default value when not specified', async () => {
    const {container} = render(<Banner title="test" />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .toHaveAttribute('data-actions-layout', 'default')
  })

  it('should render data-flush attribute when flush is true', async () => {
    const {container} = render(<Banner title="test" flush />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .toHaveAttribute('data-flush')
  })

  it('should not render data-flush attribute when flush is false', async () => {
    const {container} = render(<Banner title="test" />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Banner"]'))
      .not.toHaveAttribute('data-flush')
  })

  describe('Banner.Title', () => {
    it('should render as a h2 element by default', async () => {
      render(
        <Banner>
          <Banner.Title>test</Banner.Title>
        </Banner>,
      )
      await expect.element(page.getByRole('heading', {level: 2, name: 'test'})).toBeInTheDocument()
    })

    it('should support rendering as any heading element above level 2', async () => {
      const levels = [2, 3, 4, 5, 6] as const

      render(
        <>
          <Banner>
            <Banner.Title as="h2">test level 2</Banner.Title>
          </Banner>
          <Banner>
            <Banner.Title as="h3">test level 3</Banner.Title>
          </Banner>
          <Banner>
            <Banner.Title as="h4">test level 4</Banner.Title>
          </Banner>
          <Banner>
            <Banner.Title as="h5">test level 5</Banner.Title>
          </Banner>
          <Banner>
            <Banner.Title as="h6">test level 6</Banner.Title>
          </Banner>
        </>,
      )

      for (const level of levels) {
        await expect.element(page.getByRole('heading', {level, name: `test level ${level}`})).toBeInTheDocument()
      }
    })

    it('should support a custom `className` on the container element', async () => {
      render(
        <Banner>
          <Banner.Title className="custom-class">test</Banner.Title>
        </Banner>,
      )
      await expect.element(page.getByRole('heading', {name: 'test'})).toHaveClass('custom-class')
    })

    it('should pass extra props onto the container element', async () => {
      render(
        <Banner>
          <Banner.Title data-testid="test">test</Banner.Title>
        </Banner>,
      )
      await expect.element(page.getByRole('heading', {name: 'test'})).toHaveAttribute('data-testid', 'test')
    })
  })

  describe('Banner.Description', () => {
    it('should support a custom `className` on the container element', async () => {
      render(
        <Banner>
          <Banner.Title>test title</Banner.Title>
          <Banner.Description className="custom-class">test description</Banner.Description>
        </Banner>,
      )
      await expect.element(page.getByText('test description')).toHaveClass('custom-class')
    })

    it('should pass extra props onto the container element', async () => {
      render(
        <Banner>
          <Banner.Title>test title</Banner.Title>
          <Banner.Description data-testid="test">test description</Banner.Description>
        </Banner>,
      )
      await expect.element(page.getByText('test description')).toHaveAttribute('data-testid', 'test')
    })
  })

  describe('action wrapping', () => {
    it('wraps long actions within a narrow banner', () => {
      const {container} = render(
        <div style={{width: 280}}>
          <Banner
            title="Protect your branches"
            actionsLayout="stacked"
            primaryAction={<Banner.PrimaryAction>Add branch ruleset</Banner.PrimaryAction>}
            secondaryAction={<Banner.SecondaryAction>Add classic branch protection rule</Banner.SecondaryAction>}
          />
        </div>,
      )
      const group = container.querySelector<HTMLElement>('[data-primary-action="leading"]')!
      const [first, second] = group.querySelectorAll('button')
      expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth)
      expect(second.getBoundingClientRect().top).toBeGreaterThan(first.getBoundingClientRect().top)
    })

    it('keeps trailing actions on one row next to a long description', () => {
      const {container} = render(
        <div style={{width: 560}}>
          <Banner
            title="Protect your branches"
            description="Repository rules let you enforce branch protections across every repository in your organization. Migrate your classic branch protection rules to rulesets to get started."
            primaryAction={<Banner.PrimaryAction>Add branch ruleset</Banner.PrimaryAction>}
            secondaryAction={<Banner.SecondaryAction>Add classic rule</Banner.SecondaryAction>}
          />
        </div>,
      )
      const group = container.querySelector<HTMLElement>('[data-primary-action="trailing"]')!
      const [secondary, primary] = group.querySelectorAll('button')
      expect(getComputedStyle(group).display).toBe('flex')
      expect(primary.getBoundingClientRect().top).toBeCloseTo(secondary.getBoundingClientRect().top, 0)
    })
  })
})
