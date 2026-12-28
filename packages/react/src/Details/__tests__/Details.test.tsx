import {useState} from 'react'
import {flushSync} from 'react-dom'
import {describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import Details from '..'
import useDetails from '../../hooks/useDetails'
import {Button} from '../../Button'
import type {ButtonProps} from '../../Button'
import {implementsClassName} from '../../utils/testing'
import classes from '../Details.module.css'

describe('Details', () => {
  implementsClassName(
    props => (
      <Details {...props}>
        <Details.Summary>Summary</Details.Summary>
      </Details>
    ),
    classes.Details,
  )
  implementsClassName(Details.Summary)
  it('Toggles when you click outside', async () => {
    const Component = () => {
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true})
      return (
        <Details data-testid="details" {...getDetailsProps()}>
          <Details.Summary>hi</Details.Summary>
        </Details>
      )
    }

    render(<Component />)

    document.body.click()

    await expect.element(page.getByTestId('details')).not.toHaveAttribute('open')
  })

  it('Accurately passes down open state', async () => {
    const Component = () => {
      const {getDetailsProps, open} = useDetails({closeOnOutsideClick: true})
      return (
        <Details {...getDetailsProps()} data-testid="details">
          <summary data-testid="summary">{open ? 'Open' : 'Closed'}</summary>
        </Details>
      )
    }

    render(<Component />)

    document.body.click()

    await expect.element(page.getByTestId('summary')).toHaveTextContent('Closed')
    await expect.element(page.getByTestId('details')).not.toHaveAttribute('open')
  })

  it('Can manipulate state with setOpen', async () => {
    const CloseButton = (props: ButtonProps) => <Button {...props} />
    const Component = () => {
      const {getDetailsProps, setOpen, open} = useDetails({closeOnOutsideClick: true, defaultOpen: true})
      return (
        <Details {...getDetailsProps()} data-testid="details">
          <summary data-testid="summary">{open ? 'Open' : 'Closed'}</summary>
          <CloseButton onClick={() => setOpen(false)}>Close</CloseButton>
        </Details>
      )
    }

    render(<Component />)

    await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))

    await expect.element(page.getByTestId('summary')).toHaveTextContent('Closed')
    await expect.element(page.getByTestId('details')).not.toHaveAttribute('open')
  })

  it('Does not toggle when you click inside', async () => {
    const Component = () => {
      const {getDetailsProps, open} = useDetails({closeOnOutsideClick: true, defaultOpen: true})
      return (
        <Details {...getDetailsProps()}>
          <summary data-testid="summary">{open ? 'Open' : 'Closed'}</summary>
          <div>
            <Button variant="primary">test</Button>
          </div>
        </Details>
      )
    }

    render(<Component />)

    await userEvent.click(page.getByRole('button', {name: 'test', exact: true}))

    await expect.element(page.getByTestId('summary')).toHaveTextContent('Open')
  })

  it('stays open when an inside click removes its target', async () => {
    const onClickOutside = vi.fn()
    const Component = () => {
      const [shown, setShown] = useState(true)
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true, defaultOpen: true, onClickOutside})
      return (
        <>
          <Details {...getDetailsProps()} data-testid="details">
            <Details.Summary>Summary</Details.Summary>
            {shown && (
              <button type="button" onClick={() => flushSync(() => setShown(false))}>
                Dismiss
              </button>
            )}
          </Details>
          <button type="button">Outside</button>
        </>
      )
    }

    render(<Component />)
    const button = page.getByRole('button', {name: 'Dismiss', exact: true}).element()
    await userEvent.click(page.getByRole('button', {name: 'Dismiss', exact: true}))

    expect(button).not.toBeInTheDocument()
    await expect.element(page.getByTestId('details')).toHaveAttribute('open')
    expect(onClickOutside).not.toHaveBeenCalled()

    await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))
    expect(onClickOutside).toHaveBeenCalledTimes(1)
    await expect.element(page.getByTestId('details')).not.toHaveAttribute('open')
  })

  it('treats clicks in nested details as inside', async () => {
    const onClickOutside = vi.fn()
    const Component = () => {
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true, defaultOpen: true, onClickOutside})
      return (
        <Details {...getDetailsProps()} data-testid="details">
          <Details.Summary>Summary</Details.Summary>
          <details open>
            <summary>Nested summary</summary>
            <button type="button">Nested button</button>
          </details>
        </Details>
      )
    }

    render(<Component />)
    await userEvent.click(page.getByRole('button', {name: 'Nested button', exact: true}))

    await expect.element(page.getByTestId('details')).toHaveAttribute('open')
    expect(onClickOutside).not.toHaveBeenCalled()
  })

  it('calls onClickOutside for a removed outside target and respects preventDefault', async () => {
    const onClickOutside = vi.fn((event: MouseEvent) => event.preventDefault())
    const Component = () => {
      const [shown, setShown] = useState(true)
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true, defaultOpen: true, onClickOutside})
      return (
        <>
          <Details {...getDetailsProps()} data-testid="details">
            <Details.Summary>Summary</Details.Summary>
          </Details>
          {shown && (
            <button type="button" onClick={() => flushSync(() => setShown(false))}>
              Outside
            </button>
          )}
        </>
      )
    }

    render(<Component />)
    const button = page.getByRole('button', {name: 'Outside', exact: true}).element()
    await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))

    expect(button).not.toBeInTheDocument()
    expect(onClickOutside).toHaveBeenCalledTimes(1)
    await expect.element(page.getByTestId('details')).toHaveAttribute('open')
  })

  describe('Details.Summary', () => {
    it('should support a custom `className` on the container element', async () => {
      render(<Details.Summary className="custom-class">test summary</Details.Summary>)
      await expect.element(page.getByText('test summary', {exact: true})).toHaveClass('custom-class')
    })

    it('should pass extra props onto the container element', async () => {
      render(<Details.Summary data-testid="test">test summary</Details.Summary>)
      await expect.element(page.getByText('test summary', {exact: true})).toHaveAttribute('data-testid', 'test')
    })
  })

  describe('Details data-component attributes', () => {
    it('renders data-component attributes', async () => {
      render(
        <Details>
          <Details.Summary>test summary</Details.Summary>
        </Details>,
      )

      await expect.element(page.getByRole('group')).toHaveAttribute('data-component', 'Details')
      await expect
        .element(page.getByText('test summary', {exact: true}))
        .toHaveAttribute('data-component', 'Details.Summary')
    })
  })
})
