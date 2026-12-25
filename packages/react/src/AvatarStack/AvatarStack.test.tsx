import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import AvatarStack from '.'
import Avatar from '../Avatar'
import Link from '../Link'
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

  it.each([
    {stackSize: 48, avatarSize: undefined, shape: 'circle', radius: '50%'},
    {stackSize: undefined, avatarSize: 48, shape: 'circle', radius: '50%'},
    {stackSize: 48, avatarSize: 48, shape: 'square', radius: '6px'},
  ] as const)(
    'sizes a linked avatar with stack size $stackSize and avatar size $avatarSize ($shape)',
    ({stackSize, avatarSize, shape, radius}) => {
      const {getByRole} = render(
        <AvatarStack size={stackSize} shape={shape}>
          <Link href="/primer">
            <Avatar alt="Primer" src="/avatar.png" size={avatarSize} />
          </Link>
        </AvatarStack>,
      )
      const link = getByRole('link', {name: 'Primer'})
      const avatar = getByRole('img', {name: 'Primer'})
      expect(link.getBoundingClientRect()).toMatchObject({width: 48, height: 48})
      expect(avatar.getBoundingClientRect()).toMatchObject({width: 48, height: 48})
      expect(getComputedStyle(avatar).borderRadius).toBe(radius)
    },
  )

  it('uses the smallest size across linked and unwrapped avatars', () => {
    const {getByRole} = render(
      <AvatarStack>
        <Link href="/primer">
          <Avatar alt="Primer" src="/avatar.png" size={48} />
        </Link>
        <Avatar alt="GitHub" src="/github.png" size={32} />
      </AvatarStack>,
    )
    expect(getByRole('img', {name: 'Primer'}).getBoundingClientRect()).toMatchObject({width: 32, height: 32})
  })

  it('respects alignRight props', async () => {
    const {container} = render(rightAvatarComp)
    const root = container.querySelector<HTMLElement>('[data-component="AvatarStack"]')
    await expect.element(root).toHaveAttribute('data-align-right', '')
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
