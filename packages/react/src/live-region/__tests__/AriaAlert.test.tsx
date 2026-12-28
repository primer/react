import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest'
import {act, render} from '@testing-library/react'
import React from 'react'
import {page, userEvent} from 'vitest/browser'
import {AriaAlert} from '../AriaAlert'
import {getLiveRegion} from './test-helpers'
import {implementsClassName} from '../../utils/testing'

describe('AriaAlert', () => {
  implementsClassName(AriaAlert)
  beforeEach(() => {
    const liveRegion = document.createElement('live-region')
    document.body.appendChild(liveRegion)
  })

  afterEach(() => {
    // Reset the live-region after each test so that we do not have overlapping
    // messages from previous tests
    const liveRegion = getLiveRegion()
    document.body.removeChild(liveRegion)
  })

  it('should have a default politeness of `assertive`', () => {
    render(<AriaAlert>test</AriaAlert>)

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('assertive')).toBe('test')
  })

  it('announces unchanged content each time a hidden alert is shown', () => {
    const liveRegion = getLiveRegion()
    const announce = vi.spyOn(liveRegion, 'announce')
    const {rerender} = render(
      <AriaAlert hidden style={{display: 'none'}}>
        Could not send
      </AriaAlert>,
    )

    expect(announce).not.toHaveBeenCalled()
    rerender(<AriaAlert style={{display: 'block'}}>Could not send</AriaAlert>)
    expect(liveRegion.getMessage('assertive')).toBe('Could not send')
    expect(announce).toHaveBeenCalledTimes(1)

    rerender(<AriaAlert hidden>Could not send</AriaAlert>)
    expect(announce).toHaveBeenCalledTimes(1)
    rerender(<AriaAlert>Could not send</AriaAlert>)
    expect(announce).toHaveBeenCalledTimes(2)
  })

  it('does not announce on reveal when announceOnShow is false', () => {
    const liveRegion = getLiveRegion()
    const announce = vi.spyOn(liveRegion, 'announce')
    const {rerender} = render(
      <AriaAlert hidden announceOnShow={false}>
        Could not send
      </AriaAlert>,
    )

    rerender(<AriaAlert announceOnShow={false}>Could not send</AriaAlert>)
    expect(announce).not.toHaveBeenCalled()
  })

  it('announces changed content only once when revealed', async () => {
    const liveRegion = getLiveRegion()
    const announce = vi.spyOn(liveRegion, 'announce')
    const {rerender} = render(<AriaAlert hidden>Old message</AriaAlert>)

    rerender(<AriaAlert>New message</AriaAlert>)
    await act(async () => {})

    expect(liveRegion.getMessage('assertive')).toBe('New message')
    expect(announce).toHaveBeenCalledTimes(1)
  })

  it('should pass additional props to the container element', () => {
    const {container} = render(<AriaAlert data-testid="container">test</AriaAlert>)

    expect(container.firstChild).toHaveAttribute('data-testid', 'container')
  })

  it('should support customizing the container element with `as`', () => {
    render(
      <AriaAlert as="span" data-testid="container">
        test
      </AriaAlert>,
    )
    expect(page.getByTestId('container').element().tagName).toBe('SPAN')
  })

  it('should update live-region element when AriaAlert goes from empty to populated', async () => {
    function TestComponent() {
      const [show, setShow] = React.useState(false)
      return (
        <>
          <AriaAlert>{show ? 'Failed to export data!' : null}</AriaAlert>
          <button
            type="button"
            onClick={() => {
              setShow(true)
            }}
          >
            Export data
          </button>
        </>
      )
    }
    render(<TestComponent />)

    const liveRegion = getLiveRegion()
    expect(liveRegion.getMessage('assertive')).toBe('')

    await userEvent.click(page.getByText('Export data'))
    expect(liveRegion.getMessage('assertive')).toBe('Failed to export data!')
  })
})
