import React from 'react'
import {render, fireEvent} from '@testing-library/react'
import {describe, it, expect, vi} from 'vitest'
import {Dialog} from './Dialog'

const noop = () => {}

describe('Dialog native props', () => {
  it('forwards root attributes and handlers while keeping modal semantics', () => {
    const ref = React.createRef<HTMLDivElement>()
    const onClick = vi.fn()
    const {getByTestId} = render(
      <Dialog
        ref={ref}
        onClose={noop}
        id="preferences"
        data-testid="dialog"
        aria-label="Preferences"
        aria-describedby="help"
        aria-modal={false}
        onClick={onClick}
      >
        <p id="help">Choose your settings.</p>
      </Dialog>,
    )
    const dialog = getByTestId('dialog')
    expect(ref.current).toBe(dialog)
    expect(dialog.id).toBe('preferences')
    expect(dialog).toHaveAccessibleName('Preferences')
    expect(dialog).toHaveAccessibleDescription('Choose your settings.')
    expect(dialog).toHaveAttribute('role', 'dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    fireEvent.click(dialog)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('accepts an explicit label reference', () => {
    const {getByRole} = render(
      <Dialog onClose={noop} aria-labelledby="external-title">
        <p id="external-title">External title</p>
      </Dialog>,
    )
    expect(getByRole('dialog')).toHaveAccessibleName('External title')
  })

  it.each([false, true])('forwards close button props and composes clicks (cancelled: %s)', cancelled => {
    const ref = React.createRef<HTMLButtonElement>()
    const onClose = vi.fn()
    const onClick = vi.fn((event: React.MouseEvent<HTMLButtonElement>) => {
      if (cancelled) event.preventDefault()
    })
    const {getByTestId} = render(
      <Dialog.CloseButton ref={ref} onClose={onClose} onClick={onClick} data-testid="close" aria-label="Dismiss" />,
    )
    const button = getByTestId('close')
    expect(ref.current).toBe(button)
    expect(button).toHaveAccessibleName('Dismiss')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledTimes(cancelled ? 0 : 1)
  })

  it('forwards footer button group props without adding a layout box', () => {
    const ref = React.createRef<HTMLDivElement>()
    const onClick = vi.fn()
    const {getByTestId, getByRole} = render(
      <Dialog onClose={noop}>
        <Dialog.Footer>
          <Dialog.Buttons
            ref={ref}
            data-testid="actions"
            role="group"
            aria-label="Actions"
            onClick={onClick}
            buttons={[{content: 'Cancel'}, {content: 'Save'}]}
          />
        </Dialog.Footer>
      </Dialog>,
    )
    const group = getByTestId('actions')
    expect(ref.current).toBe(group)
    expect(group).toHaveAccessibleName('Actions')
    expect(getComputedStyle(group).display).toBe('contents')
    const cancel = getByRole('button', {name: 'Cancel'})
    const save = getByRole('button', {name: 'Save'})
    const first = cancel.getBoundingClientRect()
    const second = save.getBoundingClientRect()
    expect(first.width).toBeGreaterThan(0)
    expect(second.width).toBeGreaterThan(0)
    expect(first.top).toBe(second.top)
    expect(first.right).toBeLessThan(second.left)
    fireEvent.click(save)
    expect(onClick).toHaveBeenCalledOnce()
  })
})

it('forwards a disabled state and a visible close button label', () => {
  const onClose = vi.fn()
  const {getByRole} = render(
    <>
      <span id="close-label">Dismiss settings</span>
      <Dialog.CloseButton onClose={onClose} aria-labelledby="close-label" disabled />
    </>,
  )
  const button = getByRole('button', {name: 'Dismiss settings'})
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(onClose).not.toHaveBeenCalled()
})
