import {hydrateRoot, type Root} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {afterEach, describe, expect, it, vi} from 'vitest'
import RelativeTime, {RelativeTimeProvider} from '.'
import type {RelativeTimeProps} from '.'
import {act, render} from '@testing-library/react'
import {implementsClassName} from '../utils/testing'

describe('RelativeTime', () => {
  implementsClassName(RelativeTime)
  it('renders a <relative-time>', () => {
    const {container} = render(<RelativeTime />)
    expect(container.firstChild?.nodeName.toLowerCase()).toEqual('relative-time')
  })

  it('renders data-component attribute', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime date={date} />)

    expect(container.firstChild).toHaveAttribute('data-component', 'RelativeTime')
  })

  it('renders a date inside', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime date={date} />)
    expect(container.textContent).toEqual('Mar 7, 2024')
  })

  it('renders a datetime inside', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime datetime={date.toJSON()} />)
    expect(container.textContent).toEqual('Mar 7, 2024')
  })

  it('renders children if passed', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime date={date}>server rendered date</RelativeTime>)
    expect(container.textContent).toEqual('server rendered date')
  })

  it('hydrates the fallback without errors when server and client time zones differ', async () => {
    const date = new Date('2024-03-07T00:30:00.000Z')
    const relativeTime = <RelativeTime date={date} />
    const toLocaleDateStringSpy = vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue('Mar 7, 2024')
    const container = document.createElement('div')
    container.innerHTML = renderToString(relativeTime)
    document.body.appendChild(container)

    toLocaleDateStringSpy.mockImplementation((_locales, options) =>
      options?.timeZone === 'UTC' ? 'Mar 7, 2024' : 'Mar 6, 2024',
    )

    const recoverableErrors: unknown[] = []
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let root: Root | undefined

    try {
      expect(container.firstChild).toHaveTextContent('Mar 7, 2024')

      await act(async () => {
        root = hydrateRoot(container, relativeTime, {
          onRecoverableError: error => recoverableErrors.push(error),
        })
      })

      expect(recoverableErrors).toEqual([])
      expect(consoleErrorSpy).not.toHaveBeenCalled()
      expect(container.firstChild).toHaveTextContent('Mar 7, 2024')
    } finally {
      toLocaleDateStringSpy.mockRestore()
      consoleErrorSpy.mockRestore()
      await act(async () => root?.unmount())
      container.remove()
    }
  })

  it('does not render no-title attribute by default', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime date={date} />)
    expect(container.firstChild).not.toHaveAttribute('no-title')
  })

  it('adds no-title attribute if noTitle={true}', () => {
    const date = new Date('2024-03-07T12:22:48.123Z')
    const {container} = render(<RelativeTime date={date} noTitle={true} />)
    expect(container.firstChild).toHaveAttribute('no-title')
  })
  describe('live={false}', () => {
    const referenceTime = Date.parse('2024-03-07T12:00:00Z')

    afterEach(() => {
      vi.useRealTimers()
    })

    it('formats against the provider reference time without reformatting', async () => {
      const {container} = render(
        <RelativeTimeProvider referenceTime={referenceTime} live={false}>
          <RelativeTime datetime="2024-03-07T11:55:00Z" />
        </RelativeTimeProvider>,
      )
      const element = container.firstChild as HTMLElement

      expect(element.nodeName.toLowerCase()).toBe('relative-time')
      expect(element).toHaveTextContent('5 minutes ago')
      expect(element).not.toHaveAttribute('datetime')
      await act(() => new Promise(resolve => setTimeout(resolve)))
      expect(element.shadowRoot?.textContent).toBe('5 minutes ago')
    })

    it.each<[string, Partial<RelativeTimeProps>]>([
      ['2024-03-07T11:55:00Z', {}],
      ['2024-03-07T13:00:00Z', {}],
      ['2024-01-02T00:00:00Z', {}],
      ['2023-06-01T00:00:00Z', {}],
      ['2024-03-05T12:00:00Z', {format: 'micro'}],
      ['2024-03-07T10:30:00Z', {format: 'elapsed'}],
      ['2024-01-01T10:30:00Z', {format: 'elapsed', precision: 'month'}],
      ['2024-03-07T10:30:00Z', {format: 'duration'}],
      ['2024-03-07T11:00:00Z', {format: 'datetime'}],
      ['2024-02-01T00:00:00Z', {tense: 'past', format: 'relative'}],
    ])('matches the live element for %s %o', async (datetime, props) => {
      vi.useFakeTimers({toFake: ['Date']})
      vi.setSystemTime(referenceTime)
      const {container} = render(
        <>
          <RelativeTime datetime={datetime} lang="en" time-zone="UTC" {...props} />
          <RelativeTime datetime={datetime} referenceTime={referenceTime} live={false} {...props} />
        </>,
      )
      const [live, frozen] = Array.from(container.children) as HTMLElement[]
      await act(() => Promise.resolve())

      expect(frozen.shadowRoot?.textContent).toBe(live.shadowRoot?.textContent)
      expect(frozen.getAttribute('title')).toBe(live.getAttribute('title'))
    })

    it('lets a timestamp override the provider', () => {
      const {container} = render(
        <RelativeTimeProvider referenceTime={referenceTime} live={false}>
          <RelativeTime datetime="2024-03-07T11:55:00Z" live />
        </RelativeTimeProvider>,
      )
      expect(container.firstChild).toHaveAttribute('datetime', '2024-03-07T11:55:00.000Z')
    })
  })
})
