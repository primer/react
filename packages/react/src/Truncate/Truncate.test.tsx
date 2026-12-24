import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import Truncate from '../Truncate'
import Link from '../Link'
import {implementsClassName} from '../utils/testing'
import classes from './Truncate.module.css'

describe('Truncate', () => {
  implementsClassName(Truncate, classes.Truncate)

  it('renders a <div> by default', () => {
    render(<Truncate title="a-long-branch-name" />)
    expect(page.getByTitle('a-long-branch-name').element().nodeName).toEqual('DIV')
  })

  it('respects the maxWidth prop', async () => {
    render(<Truncate maxWidth={250} title="a-long-branch-name" />)
    await expect.element(page.getByTitle('a-long-branch-name')).toHaveStyle('max-width: 250px')
  })

  it('respects the inline prop', async () => {
    render(<Truncate inline title="a-long-branch-name" />)
    await expect.element(page.getByTitle('a-long-branch-name')).toHaveStyle('display: inline-block')
  })

  it('does not apply inline styles when the inline prop is false', async () => {
    render(<Truncate inline={false} title="a-long-branch-name" />)
    const truncate = page.getByTitle('a-long-branch-name')
    await expect.element(truncate).toHaveStyle('display: block')
    await expect.element(truncate).toHaveStyle('vertical-align: baseline')
  })

  it('expands on hover when the expandable prop is set', async () => {
    render(
      <Truncate expandable title="a-long-branch-name">
        a-long-branch-name
      </Truncate>,
    )
    const truncate = page.getByTitle('a-long-branch-name')
    await userEvent.hover(truncate)
    await expect.element(truncate).toHaveStyle('max-width: 10000px')
  })

  it('does not expand on hover when the expandable prop is false', async () => {
    render(
      <Truncate expandable={false} title="a-long-branch-name">
        a-long-branch-name
      </Truncate>,
    )
    const truncate = page.getByTitle('a-long-branch-name')
    await userEvent.hover(truncate)
    expect(truncate.element().matches(':hover')).toBe(true)
    await expect.element(truncate).toHaveStyle('max-width: 125px')
  })

  it('passes the inline prop through to the `as` component', async () => {
    render(
      <Truncate as={Link} href="https://example.com" title="https://example.com" maxWidth={600} inline>
        https://example.com
      </Truncate>,
    )
    const link = page.getByRole('link', {name: 'https://example.com', exact: true})
    expect(link.element().nodeName).toEqual('A')
    await expect.element(link).toHaveAttribute('data-inline', 'true')
    await expect.element(link).toHaveAttribute('data-component', 'Link')
    await expect.element(link).toHaveStyle('display: inline-block')
  })

  it('forwards the inline prop to custom `as` components', async () => {
    const Custom = ({inline, ...props}: {inline?: boolean} & React.HTMLAttributes<HTMLElement>) => (
      <span {...props} data-received-inline={String(inline)} />
    )
    render(<Truncate as={Custom} inline title="a-long-branch-name" />)
    await expect.element(page.getByTitle('a-long-branch-name')).toHaveAttribute('data-received-inline', 'true')
  })

  it('does not pass the inline prop to DOM elements', async () => {
    render(<Truncate as="span" inline title="a-long-branch-name" />)
    await expect.element(page.getByTitle('a-long-branch-name')).not.toHaveAttribute('inline')
  })
})
