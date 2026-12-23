import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import AvatarStack from '.'
import Avatar from '../Avatar'
import {Tooltip} from '../TooltipV2'
import {implementsClassName} from '../utils/testing'
import classes from './AvatarStack.module.css'

const avatarComp = (
  <AvatarStack>
    <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
    <img src="https://avatars.githubusercontent.com/github" alt="" />
    <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
    <img src="https://avatars.githubusercontent.com/github" alt="" />
  </AvatarStack>
)

const rightAvatarComp = (
  <AvatarStack alignRight>
    <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
    <img src="https://avatars.githubusercontent.com/github" alt="" />
    <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
    <img src="https://avatars.githubusercontent.com/github" alt="" />
  </AvatarStack>
)

describe('AvatarStack', () => {
  implementsClassName(AvatarStack, classes.AvatarStack)

  describe('AvatarStack data-component attributes', () => {
    it('renders AvatarStack with data-component attribute', async () => {
      const {container} = render(avatarComp)
      const root = container.querySelector<HTMLElement>('[data-component="AvatarStack"]')
      await expect.element(root).toBeInTheDocument()
    })

    it('renders AvatarStack.Body with data-component attribute', async () => {
      const {container} = render(avatarComp)
      const body = container.querySelector<HTMLElement>('[data-component="AvatarStack.Body"]')
      await expect.element(body).toBeInTheDocument()
    })
  })

  it.each([
    {variant: 'cascade', count: 1, minimumWidth: '40px'},
    {variant: 'cascade', count: 2, minimumWidth: '58px'},
    {variant: 'cascade', count: 3, minimumWidth: '64px'},
    {variant: 'stack', count: 1, minimumWidth: '40px'},
    {variant: 'stack', count: 2, minimumWidth: '58px'},
    {variant: 'stack', count: 3, minimumWidth: '76px'},
  ] as const)(
    'uses the $variant layout for $count avatars when optional children are omitted',
    async ({variant, count, minimumWidth}) => {
      const {container} = render(
        <AvatarStack size={40} variant={variant}>
          {['one', 'two', 'three'].slice(0, count).map(name => (
            <img key={name} src="/avatar.png" alt="" />
          ))}
          {null}
          {null}
          {false}
        </AvatarStack>,
      )
      const root = container.querySelector<HTMLElement>('[data-component="AvatarStack"]')
      await expect.element(root).toHaveAttribute('data-avatar-count', String(count))
      await expect.poll(() => (root ? getComputedStyle(root).minWidth : null)).toBe(minimumWidth)
    },
  )

  it('respects alignRight props', async () => {
    const {container} = render(rightAvatarComp)
    const root = container.querySelector<HTMLElement>('[data-component="AvatarStack"]')
    await expect.element(root).toHaveAttribute('data-align-right', '')
  })

  it.each(['ltr', 'rtl'] as const)('keeps the %s page direction for tooltips inside an alignRight stack', async dir => {
    render(
      <div dir={dir}>
        <AvatarStack alignRight>
          <span>
            <Tooltip text="monalisa is editing this entry.">
              <a href="#monalisa">
                <Avatar src="/avatar.png" alt="" />
              </a>
            </Tooltip>
          </span>
          <span>
            <Tooltip.Root>
              <Tooltip.Trigger>
                <Avatar src="/avatar.png" alt="" />
              </Tooltip.Trigger>
              <Tooltip.Popup>hubot is viewing this entry.</Tooltip.Popup>
            </Tooltip.Root>
          </span>
        </AvatarStack>
      </div>,
    )
    await expect.element(page.getByText('monalisa is editing this entry.')).toHaveStyle({direction: dir})
    await expect.element(page.getByText('hubot is viewing this entry.')).toHaveStyle({direction: dir})
    await expect.element(page.getByRole('link')).toHaveStyle({direction: 'rtl'})
  })

  it('should have a tabindex of 0 if there are no interactive children', async () => {
    const {container} = render(avatarComp)
    await expect.element(container.querySelector<HTMLElement>('[tabindex="0"]')).toBeInTheDocument()
  })

  it('should not have a tabindex if there are interactive children', async () => {
    const {container} = render(
      <AvatarStack>
        <button type="button">Click me</button>
      </AvatarStack>,
    )
    await expect.element(container.querySelector<HTMLElement>('[tabindex="0"]')).not.toBeInTheDocument()
  })

  it('should not have a tabindex if disableExpand is true', async () => {
    const {container} = render(
      <AvatarStack disableExpand>
        <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
        <img src="https://avatars.githubusercontent.com/github" alt="" />
      </AvatarStack>,
    )
    await expect.element(container.querySelector<HTMLElement>('[tabindex="0"]')).not.toBeInTheDocument()
  })

  it('should support `style` prop on the outermost element', async () => {
    const style = {backgroundColor: 'red'}
    const {container} = render(
      <AvatarStack style={style}>
        <img src="https://avatars.githubusercontent.com/u/7143434?v=4" alt="" />
        <img src="https://avatars.githubusercontent.com/github" alt="" />
      </AvatarStack>,
    )
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="AvatarStack"]'))
      .toHaveStyle('background-color: rgb(255, 0, 0)')
  })
})
