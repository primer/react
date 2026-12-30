import {render as HTMLRender} from '@testing-library/react'
import Breadcrumbs from '../'
import {describe, expect, it} from 'vitest'
import classes from '../Breadcrumbs.module.css'
import {implementsClassName} from '../../utils/testing'

describe('Breadcrumbs.Item', () => {
  implementsClassName(Breadcrumbs.Item, classes.Item)

  it('renders an <a> by default', () => {
    const {container} = HTMLRender(<Breadcrumbs.Item />)
    expect(container.firstChild?.nodeName).toEqual('A')
  })

  it('renders data-component attribute', async () => {
    const {container} = HTMLRender(<Breadcrumbs.Item />)
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Breadcrumbs.Item"]'))
      .toBeInTheDocument()
  })

  it('renders Breadcrumbs.MenuItem data-component when overflow="menu"', async () => {
    const {container} = HTMLRender(
      <Breadcrumbs overflow="menu">
        <Breadcrumbs.Item href="#">1</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">2</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">3</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">4</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">5</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">6</Breadcrumbs.Item>
      </Breadcrumbs>,
    )

    await expect
      .element(container.querySelector<HTMLElement>('[data-component="Breadcrumbs.MenuItem"]'))
      .toBeInTheDocument()
  })

  it('respects the "selected" prop', () => {
    const {container, rerender} = HTMLRender(<Breadcrumbs.Item selected />)
    const item = container.firstChild as HTMLElement
    expect(item).toHaveAttribute('aria-current', 'page')
    expect(item).toHaveClass('selected')

    rerender(<Breadcrumbs.Item />)
    expect(item).not.toHaveAttribute('aria-current')
    expect(item).not.toHaveClass('selected')
  })
})
