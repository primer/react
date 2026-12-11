import {describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import Label from '../Label'
import {implementsClassName} from '../utils/testing'
import classes from './Label.module.css'

describe('Label', () => {
  implementsClassName(Label, classes.Label)

  it('renders data-component="Label" on the root element', async () => {
    render(<Label>Default</Label>)
    await expect.element(page.getByText('Default', {exact: true})).toHaveAttribute('data-component', 'Label')
  })

  it('renders text node child', () => {
    render(<Label>Default</Label>)
    expect(page.getByText('Default', {exact: true}).element().textContent).toEqual('Default')
  })
  it('default size is rendered as "small"', async () => {
    render(<Label>Default</Label>)

    // Expect the label to have the default size
    await expect.element(page.getByText('Default', {exact: true})).toHaveAttribute('data-size', 'small')
  })
  it('default variant is rendered as "default"', async () => {
    render(<Label>Default</Label>)

    await expect.element(page.getByText('Default', {exact: true})).toHaveAttribute('data-variant', 'default')
  })

  describe('as="button"', () => {
    it('renders a native button element', async () => {
      render(<Label as="button">Clickable</Label>)

      await expect.element(page.getByRole('button', {name: 'Clickable'})).toBeInTheDocument()
    })

    it('defaults to type="button" so it does not submit an enclosing form', async () => {
      render(<Label as="button">Clickable</Label>)

      await expect.element(page.getByRole('button', {name: 'Clickable'})).toHaveAttribute('type', 'button')
    })

    it('allows the type attribute to be overridden', async () => {
      render(
        <Label as="button" type="submit">
          Submit
        </Label>,
      )

      await expect.element(page.getByRole('button', {name: 'Submit'})).toHaveAttribute('type', 'submit')
    })

    it('calls onClick when clicked', async () => {
      const onClick = vi.fn()
      render(
        <Label as="button" onClick={onClick}>
          Clickable
        </Label>,
      )

      await userEvent.click(page.getByRole('button', {name: 'Clickable'}).element())

      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('supports the disabled attribute', async () => {
      render(
        <Label as="button" disabled>
          Clickable
        </Label>,
      )

      await expect.element(page.getByRole('button', {name: 'Clickable'})).toBeDisabled()
    })

    it('supports the aria-disabled attribute', async () => {
      render(
        <Label as="button" aria-disabled="true">
          Clickable
        </Label>,
      )

      await expect.element(page.getByRole('button', {name: 'Clickable'})).toHaveAttribute('aria-disabled', 'true')
    })
  })

  describe('trailingAction', () => {
    it('does not render a trailing action by default', () => {
      render(<Label>Default</Label>)

      expect(page.getByTestId('trailing-action').query()).toBeNull()
    })

    it('renders an element type as the trailing action', async () => {
      const TrailingIcon = () => <svg data-testid="trailing-action" aria-hidden="true" />
      render(<Label trailingAction={TrailingIcon}>Default</Label>)

      await expect.element(page.getByTestId('trailing-action')).toBeInTheDocument()
    })

    it('renders a rendered element as the trailing action', async () => {
      render(<Label trailingAction={<svg data-testid="trailing-action" aria-hidden="true" />}>Default</Label>)

      await expect.element(page.getByTestId('trailing-action')).toBeInTheDocument()
    })

    it('renders a string as the trailing action text instead of treating it as a component', async () => {
      render(<Label trailingAction="icon">Default</Label>)

      await expect.element(page.getByText('icon')).toBeInTheDocument()
    })

    it('renders a falsy number like 0 as the trailing action', async () => {
      render(<Label trailingAction={0}>Default</Label>)

      await expect.element(page.getByText('0')).toBeInTheDocument()
    })

    it('renders the trailing action inside a data-component="trailingAction" wrapper', async () => {
      render(<Label trailingAction={<svg data-testid="trailing-action" aria-hidden="true" />}>Default</Label>)

      const wrapper = page.getByTestId('trailing-action').element().closest('[data-component="trailingAction"]')
      expect(wrapper).not.toBeNull()
    })
  })
})
