import {describe, expect, it, vi} from 'vitest'
import {act, render} from '@testing-library/react'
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

  it.each(['mouse', 'keyboard'] as const)('Can open from an outside button using %s', async input => {
    const onClickOutside = vi.fn()
    const Component = () => {
      const {getDetailsProps, setOpen} = useDetails({closeOnOutsideClick: true, onClickOutside})
      return (
        <>
          <Details {...getDetailsProps()} data-testid="details">
            <Details.Summary>Summary</Details.Summary>
            Content
          </Details>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <button type="button">Outside</button>
        </>
      )
    }

    render(<Component />)

    const openButton = page.getByRole('button', {name: 'Open', exact: true})
    const details = page.getByTestId('details')
    for (let i = 0; i < 2; i++) {
      if (input === 'mouse') {
        await userEvent.click(openButton)
      } else {
        act(() => openButton.element().focus())
        await userEvent.keyboard('{Enter}')
      }

      await expect.element(details).toHaveAttribute('open')
      expect(onClickOutside).toHaveBeenCalledTimes(i)

      await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))

      await expect.element(details).not.toHaveAttribute('open')
      expect(onClickOutside).toHaveBeenCalledTimes(i + 1)
    }
  })

  it('Allows onClickOutside to prevent closing', async () => {
    const onClickOutside = vi.fn((event: MouseEvent) => event.preventDefault())
    const Component = () => {
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true, defaultOpen: true, onClickOutside})
      return (
        <>
          <Details {...getDetailsProps()} data-testid="details">
            <Details.Summary>Summary</Details.Summary>
          </Details>
          <button type="button">Outside</button>
        </>
      )
    }

    render(<Component />)

    await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))

    await expect.element(page.getByTestId('details')).toHaveAttribute('open')
    expect(onClickOutside).toHaveBeenCalledTimes(1)
  })

  it.each(['preventDefault', 'stopPropagation'] as const)('Allows an outside click handler to %s', async method => {
    const Component = () => {
      const {getDetailsProps} = useDetails({closeOnOutsideClick: true, defaultOpen: true})
      return (
        <>
          <Details {...getDetailsProps()} data-testid="details">
            <Details.Summary>Summary</Details.Summary>
          </Details>
          <button type="button" onClick={event => event[method]()}>
            Outside
          </button>
        </>
      )
    }

    render(<Component />)

    await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))

    await expect.element(page.getByTestId('details')).toHaveAttribute('open')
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
