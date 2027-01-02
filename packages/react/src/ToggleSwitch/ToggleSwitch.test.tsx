import {page, userEvent} from 'vitest/browser'
import {describe, expect, it, vi} from 'vitest'
import React from 'react'
import {render, fireEvent} from '@testing-library/react'
import ToggleSwitch from './'
import {implementsClassName} from '../utils/testing'
import classes from './ToggleSwitch.module.css'

const SWITCH_LABEL_TEXT = 'Switch label'

describe('ToggleSwitch', () => {
  implementsClassName(ToggleSwitch, classes.ToggleSwitch)
  it('renders a switch that is turned off', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders a switch that is turned on', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" defaultChecked />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'true')
  })

  it('uses custom On text', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch buttonLabelOn="Engaged" aria-labelledby="switchLabel" defaultChecked />
      </>,
    )
    await expect.element(page.getByText('Engaged')).toBeInTheDocument()
  })

  it('uses custom Off text', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch buttonLabelOff="Deactivated" aria-labelledby="switchLabel" />
      </>,
    )
    await expect.element(page.getByText('Deactivated')).toBeInTheDocument()
  })

  it('renders a switch that is disabled', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" disabled />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    // Browser clicks wait for aria-disabled controls to become enabled.
    fireEvent.click(toggleSwitch.element())
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders a switch whose state is loading', async () => {
    const {container} = render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" loading />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)
    const loadingSpinner = container.querySelector('svg')

    expect(loadingSpinner).toBeDefined()
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggleSwitch.element())
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
  })

  it('switches from off to on uncontrolled', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggleSwitch)
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches from off to on uncontrolled when clicking on status label', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)
    const toggleSwitchStatusLabel = page.getByText('Off')

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggleSwitchStatusLabel)
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'true')
  })

  it('ensures the status label cannot toggle a disabled switch', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" disabled />
      </>,
    )
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)
    const toggleSwitchStatusLabel = page.getByText('Off')

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggleSwitchStatusLabel)
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
  })

  it('switches from off to on with a controlled prop', async () => {
    const ControlledSwitchComponent = () => {
      const [isOn, setIsOn] = React.useState(false)

      const onClick = () => {
        setIsOn(!isOn)
      }

      return (
        <>
          <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
          <ToggleSwitch onClick={onClick} checked={isOn} aria-labelledby="switchLabel" />
        </>
      )
    }
    render(<ControlledSwitchComponent />)
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggleSwitch)
    await expect.element(toggleSwitch).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls onChange when the switch is toggled', async () => {
    const handleChange = vi.fn()
    const ControlledSwitchComponent = ({handleSwitchChange}: {handleSwitchChange: (on: boolean) => void}) => {
      const [isOn, setIsOn] = React.useState(false)

      const onClick = () => {
        setIsOn(!isOn)
      }

      return (
        <>
          <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
          <ToggleSwitch onClick={onClick} onChange={handleSwitchChange} checked={isOn} aria-labelledby="switchLabel" />
        </>
      )
    }
    render(<ControlledSwitchComponent handleSwitchChange={handleChange} />)
    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)

    await userEvent.click(toggleSwitch)
    expect(handleChange).toHaveBeenCalledWith(true)
  })

  it('does not call onChange on mount or when checked changes externally', () => {
    const handleChange = vi.fn()
    const {rerender} = render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch checked={false} onChange={handleChange} aria-labelledby="switchLabel" />
      </>,
    )
    expect(handleChange).not.toHaveBeenCalled()

    rerender(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch checked={true} onChange={handleChange} aria-labelledby="switchLabel" />
      </>,
    )
    expect(handleChange).not.toHaveBeenCalled()
  })

  it('does not call onChange when a new inline onChange is passed on rerender', () => {
    const handleChange = vi.fn()
    const {rerender} = render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch checked={false} onChange={() => handleChange()} aria-labelledby="switchLabel" />
      </>,
    )
    expect(handleChange).not.toHaveBeenCalled()

    // A new `onChange` identity each render previously re-ran the effect and
    // fired the callback; it must not be called without a user interaction.
    rerender(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch checked={false} onChange={() => handleChange()} aria-labelledby="switchLabel" />
      </>,
    )
    expect(handleChange).not.toHaveBeenCalled()
  })

  it('can pass data attributes to the rendered component', async () => {
    const TEST_ID = 'a test id'
    const ControlledSwitchComponent = () => {
      return (
        <>
          <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
          <ToggleSwitch data-testid={TEST_ID} defaultChecked aria-labelledby="switchLabel" />
        </>
      )
    }
    render(<ControlledSwitchComponent />)
    const toggleSwitch = page.getByTestId(TEST_ID)
    await expect.element(toggleSwitch).toBeInTheDocument()
  })

  it('renders a switch that has button type button', async () => {
    render(
      <>
        <div id="switchLabel">{SWITCH_LABEL_TEXT}</div>
        <ToggleSwitch aria-labelledby="switchLabel" />
      </>,
    )

    const toggleSwitch = page.getByLabelText(SWITCH_LABEL_TEXT)
    await expect.element(toggleSwitch).toHaveAttribute('type', 'button')
  })

  it.each([
    ['submit', 'disabled'],
    ['submit', 'loading'],
    ['reset', 'disabled'],
    ['reset', 'loading'],
  ] as const)('does not %s the form when %s', async (buttonType, state) => {
    const onFormAction = vi.fn((event: React.FormEvent<HTMLFormElement>) => event.preventDefault())
    render(
      <form onSubmit={onFormAction} onReset={onFormAction}>
        <span id="switchLabel">{SWITCH_LABEL_TEXT}</span>
        <ToggleSwitch
          aria-labelledby="switchLabel"
          buttonType={buttonType}
          disabled={state === 'disabled'}
          loading={state === 'loading'}
        />
      </form>,
    )

    const button = page.getByRole('button', {name: SWITCH_LABEL_TEXT})
    await userEvent.tab()
    await expect.element(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onFormAction).not.toHaveBeenCalled()

    // Browser clicks wait for aria-disabled controls to become enabled.
    fireEvent.click(button.element())
    expect(onFormAction).not.toHaveBeenCalled()
  })

  it.each(['submit', 'reset'] as const)('allows an enabled switch to %s the form', async buttonType => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => event.preventDefault())
    const onReset = vi.fn()
    render(
      <form onSubmit={onSubmit} onReset={onReset}>
        <span id="switchLabel">{SWITCH_LABEL_TEXT}</span>
        <ToggleSwitch aria-labelledby="switchLabel" buttonType={buttonType} />
      </form>,
    )

    const button = page.getByRole('button', {name: SWITCH_LABEL_TEXT})
    const onFormAction = buttonType === 'submit' ? onSubmit : onReset
    await userEvent.click(button)
    expect(onFormAction).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Enter}')
    expect(onFormAction).toHaveBeenCalledTimes(2)
  })

  it('supports a `ref` on the inner <button> element', () => {
    const ref = vi.fn()

    render(
      <>
        <span id="label">label</span>
        <ToggleSwitch ref={ref} aria-labelledby="label" />
      </>,
    )

    expect(ref).toHaveBeenCalled()
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLButtonElement))
  })

  it('displays a loading label', async () => {
    const TEST_ID = 'a test id'

    render(
      <>
        <span id="label">label</span>
        <ToggleSwitch data-testid={TEST_ID} aria-labelledby="label" loadingLabelDelay={0} loading />
      </>,
    )

    const toggleSwitch = page.getByTestId(TEST_ID)
    await expect.element(toggleSwitch).toHaveTextContent('Loading')
  })
})
