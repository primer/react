import React from 'react'
import {render as rtlRender, screen, waitFor} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {SearchIcon} from '@primer/octicons-react'
import {getLiveRegion} from '../live-region/__tests__/test-helpers'
import {FeatureFlags} from '../FeatureFlags'
import {implementsClassName} from '../utils/testing'
import {SelectPanel} from './SelectPanel'
import {SelectPanelMessage as LegacySelectPanelMessage} from './SelectPanelMessage'

const {Loading: SelectPanelLoading, Message: SelectPanelMessage} = SelectPanel

describe('SelectPanel status parts', () => {
  implementsClassName(({className}) => (
    <SelectPanelMessage className={className} variant="empty" title="No results">
      Try another query.
    </SelectPanelMessage>
  ))

  const render = (ui: React.ReactNode) =>
    rtlRender(ui, {
      wrapper: ({children}) => (
        <FeatureFlags flags={{primer_react_select_panel_composable_adapter: true}}>{children}</FeatureFlags>
      ),
    })

  beforeEach(() => {
    document.body.appendChild(document.createElement('live-region'))
  })

  afterEach(() => {
    getLiveRegion().remove()
  })

  it('keeps configured messages on the non-announcing legacy path even when the flag is enabled', async () => {
    const onAction = vi.fn()
    const message = (title: string, body: string) => (
      <LegacySelectPanelMessage
        variant="error"
        title={title}
        icon={SearchIcon}
        className="configured-message"
        action={
          <button type="button" onClick={onAction}>
            Retry
          </button>
        }
      >
        {body}
      </LegacySelectPanelMessage>
    )
    const {container, rerender} = render(message('', 'Try again.'))
    const root = container.querySelector('[data-component="SelectPanel.Message"]')
    expect(root).toHaveClass('configured-message')
    expect(root).not.toHaveAttribute('data-size')
    expect(root).not.toHaveAttribute('data-variant')
    expect(root).not.toHaveAttribute('data-has-icon')
    expect(Array.from(root?.children ?? [], child => child.getAttribute('data-component'))).toEqual([
      'SelectPanel.MessageIcon',
      'SelectPanel.MessageTitle',
      'SelectPanel.MessageBody',
      'SelectPanel.MessageAction',
    ])
    expect(root?.querySelector('[data-component="SelectPanel.MessageTitle"]')).toBeEmptyDOMElement()
    expect(root?.querySelector('.octicon-search')).not.toBeNull()
    expect(getLiveRegion().getMessage('polite')).toBe('')
    await userEvent.click(page.getByRole('button', {name: 'Retry', exact: true}))
    expect(onAction).toHaveBeenCalledOnce()

    rerender(message('Search unavailable', 'Try another query.'))
    expect(root?.querySelector(':scope > [data-component="SelectPanel.MessageTitle"]')).toHaveTextContent(
      'Search unavailable',
    )
    expect(root?.querySelector(':scope > [data-component="SelectPanel.MessageBody"]')).toHaveTextContent(
      'Try another query.',
    )
    expect(getLiveRegion().getMessage('polite')).toBe('')
    expect(getLiveRegion().getMessage('assertive')).toBe('')
  })

  describe.each([undefined, false])('with the message flag set to %s', enabled => {
    const renderLegacy = (ui: React.ReactNode) =>
      rtlRender(ui, {
        wrapper: ({children}) =>
          enabled === undefined ? (
            children
          ) : (
            <FeatureFlags flags={{primer_react_select_panel_composable_adapter: enabled}}>{children}</FeatureFlags>
          ),
      })

    it.each([
      {variant: 'empty', icon: undefined},
      {variant: 'warning', icon: undefined},
      {variant: 'error', icon: SearchIcon},
    ] as const)('preserves the legacy $variant markup, action and announcement behavior', async ({variant, icon}) => {
      const onAction = vi.fn()
      const props = {
        variant,
        icon,
        title: 'Search unavailable',
        className: 'custom-message',
        action: (
          <button type="button" onClick={onAction}>
            Retry
          </button>
        ),
      }
      const messages = (body: string) => (
        <>
          <div data-testid="legacy">
            <LegacySelectPanelMessage {...props}>{body}</LegacySelectPanelMessage>
          </div>
          <div data-testid="current">
            <SelectPanelMessage {...props}>{body}</SelectPanelMessage>
          </div>
        </>
      )
      const {rerender} = renderLegacy(messages('Try again.'))
      const current = page.getByTestId('current')
      const legacy = page.getByTestId('legacy')

      expect(current.element().innerHTML).toBe(legacy.element().innerHTML)
      expect(getLiveRegion().getMessage('polite')).toBe('')
      expect(getLiveRegion().getMessage('assertive')).toBe('')
      await userEvent.click(current.getByRole('button', {name: 'Retry'}))
      expect(onAction).toHaveBeenCalledOnce()

      rerender(messages('Try another query.'))
      expect(current.element().innerHTML).toBe(legacy.element().innerHTML)
      expect(getLiveRegion().getMessage('polite')).toBe('')
      expect(getLiveRegion().getMessage('assertive')).toBe('')
    })

    it('retains the empty title element as a direct child', () => {
      const {container} = renderLegacy(
        <SelectPanelMessage variant="empty" title="">
          Try another query.
        </SelectPanelMessage>,
      )
      const message = container.querySelector('[data-component="SelectPanel.Message"]')
      expect(message?.querySelector(':scope > [data-component="SelectPanel.MessageTitle"]')).toBeEmptyDOMElement()
      expect(message?.querySelector(':scope > [data-component="SelectPanel.MessageBody"]')).toHaveTextContent(
        'Try another query.',
      )
    })

    it('does not activate the inline layout or announcements before opting in', () => {
      const {container} = renderLegacy(
        <SelectPanelMessage size="inline" variant="warning">
          Some results could not be loaded.
        </SelectPanelMessage>,
      )
      const message = container.querySelector('[data-component="SelectPanel.Message"]')
      expect(message).not.toHaveAttribute('data-size')
      expect(message?.querySelector(':scope > [data-component="SelectPanel.MessageBody"]')).toHaveTextContent(
        'Some results could not be loaded.',
      )
      expect(getLiveRegion().getMessage('polite')).toBe('')
    })
  })

  it('restores legacy markup when the flag is turned off', () => {
    const message = (enabled: boolean) => (
      <FeatureFlags flags={{primer_react_select_panel_composable_adapter: enabled}}>
        <SelectPanelMessage variant="warning" title="Search unavailable" data-testid="message">
          Try again.
        </SelectPanelMessage>
      </FeatureFlags>
    )
    const {rerender} = rtlRender(message(true))
    const root = page.getByTestId('message').element()
    const title = () => page.getByText('Search unavailable', {exact: true}).element()
    expect(title().parentElement).not.toBe(root)
    expect(root).toHaveAttribute('data-size', 'full')

    rerender(message(false))
    expect(title().parentElement).toBe(root)
    expect(root).not.toHaveAttribute('data-size')

    rerender(message(true))
    expect(title().parentElement).not.toBe(root)
    expect(root).toHaveAttribute('data-size', 'full')
  })

  it.each(['empty', 'warning', 'error'] as const)('announces a full %s message politely when shown', variant => {
    const ref = React.createRef<HTMLDivElement>()
    render(
      <SelectPanelMessage ref={ref} variant={variant} title="Nothing to display" data-testid="message">
        Try a different query.
      </SelectPanelMessage>,
    )

    expect(ref.current).toBe(screen.getByTestId('message'))
    expect(ref.current).toHaveAttribute('data-size', 'full')
    expect(getLiveRegion().getMessage('polite')).toContain('Nothing to display')
    expect(getLiveRegion().getMessage('polite')).toContain('Try a different query.')
    expect(getLiveRegion().getMessage('assertive')).toBe('')
  })

  it('supports a compact inline message without a title', () => {
    render(
      <SelectPanelMessage size="inline" variant="warning" className="custom-message" data-testid="message">
        Some results could not be loaded.
      </SelectPanelMessage>,
    )

    expect(screen.getByTestId('message')).toHaveAttribute('data-size', 'inline')
    expect(screen.getByTestId('message')).toHaveClass('custom-message')
    expect(getLiveRegion().getMessage('polite')).toBe('Some results could not be loaded.')
  })

  it('retains the custom icon and action API without including actions in announcements', async () => {
    function Message() {
      const [attempts, setAttempts] = React.useState(0)
      return (
        <SelectPanelMessage
          variant="error"
          title="Search failed"
          icon={SearchIcon}
          action={
            <button type="button" onClick={() => setAttempts(attempts + 1)}>
              Retry request ({attempts})
            </button>
          }
          data-testid="message"
        >
          Please try again.
        </SelectPanelMessage>
      )
    }
    render(<Message />)
    const message = getLiveRegion().getMessage('polite')

    expect(screen.getByTestId('message').querySelector('.octicon-search')).not.toBeNull()
    expect(message).toContain('Search failed')
    expect(message).toContain('Please try again.')
    expect(message).not.toContain('Retry request')
    await userEvent.click(page.getByRole('button', {name: 'Retry request (0)'}))
    expect(screen.getByRole('button', {name: 'Retry request (1)'})).toBeInTheDocument()
    expect(getLiveRegion().getMessage('polite')).toBe(message)
  })

  it('announces changed message content', async () => {
    const {rerender} = render(
      <SelectPanelMessage variant="empty" title="No matches">
        Try another query.
      </SelectPanelMessage>,
    )
    rerender(
      <SelectPanelMessage variant="error" title="Search unavailable">
        Try again later.
      </SelectPanelMessage>,
    )

    await waitFor(() => expect(getLiveRegion().getMessage('polite')).toContain('Search unavailable'))
    expect(getLiveRegion().getMessage('polite')).toContain('Try again later.')
  })

  it.each(['full', 'inline'] as const)('announces loading in the %s layout without duplicate spinner text', size => {
    const ref = React.createRef<HTMLDivElement>()
    render(<SelectPanelLoading size={size} ref={ref} className="custom-loading" data-testid="loading" />)

    expect(ref.current).toBe(screen.getByTestId('loading'))
    expect(ref.current).toHaveAttribute('data-size', size)
    expect(ref.current).toHaveClass('custom-loading')
    expect(ref.current).toHaveTextContent('Loading items...')
    expect(getLiveRegion().getMessage('polite')).toBe('Loading items...')
  })

  it('defaults loading to full size and supports a custom loading message', () => {
    render(<SelectPanelLoading data-testid="loading">Fetching labels...</SelectPanelLoading>)

    expect(screen.getByTestId('loading')).toHaveAttribute('data-size', 'full')
    expect(getLiveRegion().getMessage('polite')).toBe('Fetching labels...')
  })

  it('does not announce hidden status parts', () => {
    render(
      <>
        <SelectPanelLoading hidden />
        <SelectPanelMessage hidden variant="empty" title="No matches">
          Try another query.
        </SelectPanelMessage>
      </>,
    )

    expect(getLiveRegion().getMessage('polite')).toBe('')
  })

  it('announces loading when a hidden loading part becomes visible', () => {
    const {rerender} = render(<SelectPanelLoading hidden />)
    expect(getLiveRegion().getMessage('polite')).toBe('')

    rerender(<SelectPanelLoading />)

    expect(getLiveRegion().getMessage('polite')).toBe('Loading items...')
  })

  it('announces a message when a hidden message part becomes visible', () => {
    const {rerender} = render(
      <SelectPanelMessage hidden variant="empty" title="No matches">
        Try another query.
      </SelectPanelMessage>,
    )
    expect(getLiveRegion().getMessage('polite')).toBe('')

    rerender(
      <SelectPanelMessage variant="empty" title="No matches">
        Try another query.
      </SelectPanelMessage>,
    )

    expect(getLiveRegion().getMessage('polite')).toContain('No matches')
    expect(getLiveRegion().getMessage('polite')).toContain('Try another query.')
  })
})
