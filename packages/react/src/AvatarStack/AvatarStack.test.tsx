import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import AvatarStack from '.'
import Avatar from '../Avatar'
import {SkeletonAvatar} from '../SkeletonAvatar'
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
    {shape: 'square', square: false},
    {shape: 'circle', square: true},
    {shape: 'circle', square: false},
  ] as const)('matches Avatar geometry in a $shape stack with square=$square', async ({shape, square}) => {
    const {container} = render(
      <AvatarStack shape={shape} size={40}>
        <Avatar src="/avatar.png" square={square} />
        <SkeletonAvatar square={square} />
        <Avatar src="/avatar.png" square={square} size={{narrow: 24, regular: 32, wide: 64}} />
        <SkeletonAvatar square={square} size={{narrow: 24, regular: 32, wide: 64}} />
      </AvatarStack>,
    )
    const avatars = container.querySelectorAll<HTMLElement>('[data-component="Avatar"]')
    const skeletons = container.querySelectorAll<HTMLElement>('[data-component="SkeletonAvatar"]')

    for (const [index, skeleton] of Array.from(skeletons).entries()) {
      await expect.poll(() => getComputedStyle(avatars[index]).width).toBe('40px')
      await expect.poll(() => getComputedStyle(skeleton).width).toBe('40px')
      await expect.poll(() => getComputedStyle(skeleton).height).toBe('40px')
      expect(getComputedStyle(skeleton).borderRadius).toBe(getComputedStyle(avatars[index]).borderRadius)
    }
  })

  it('uses the responsive stack size instead of the skeleton size', async () => {
    const viewport = {width: window.innerWidth, height: window.innerHeight}
    try {
      render(
        <AvatarStack size={{narrow: 24, regular: 40, wide: 64}}>
          <SkeletonAvatar size={{narrow: 16, regular: 32, wide: 48}} data-testid="skeleton" />
        </AvatarStack>,
      )

      for (const {width, size} of [
        {width: 600, size: '24px'},
        {width: 1000, size: '40px'},
        {width: 1500, size: '64px'},
      ]) {
        await page.viewport(width, 600)
        await expect.element(page.getByTestId('skeleton')).toHaveStyle({width: size, height: size})
      }
    } finally {
      await page.viewport(viewport.width, viewport.height)
    }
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
