import React from 'react'
import {Banner} from './index'
import type {BannerProps, BannerPolymorphicProps, BannerTitleProps} from './Banner'
import {expectTypeOf} from 'vitest'

const divRef = React.createRef<HTMLDivElement>()
const buttonRef = React.createRef<HTMLButtonElement>()
const anchorRef = React.createRef<HTMLAnchorElement>()
const headingRef = React.createRef<HTMLHeadingElement>()

interface BannerInput extends BannerProps {
  dismissible?: boolean
  persistOnNavigation?: boolean
}

interface InitialBanner extends BannerInput {
  id: string
}

function updateBanner(existing: InitialBanner, update: Partial<BannerInput>): InitialBanner {
  return {...existing, ...update}
}

const updatedBanner = updateBanner({id: 'notice', title: 'Notice'}, {description: 'Updated notice'})
;<Banner {...updatedBanner} />

function ConfiguredBanner(props: BannerProps) {
  return <Banner {...props} />
}

;<ConfiguredBanner
  title="Notice"
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLElement>()}
/>

const linkBannerProps: BannerPolymorphicProps<'a'> = {as: 'a', href: '#notice', title: 'Notice'}
;<Banner {...linkBannerProps} ref={anchorRef} />
;<Banner.Root
  as="div"
  ref={divRef}
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLDivElement>()}
/>
;<Banner.Title as="h3" ref={headingRef} />
;<Banner.Description as="a" href="/details" ref={anchorRef} />
;<Banner.PrimaryAction
  ref={buttonRef}
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
/>
;<Banner.PrimaryAction
  as="a"
  href="/continue"
  ref={anchorRef}
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
/>
;<Banner.SecondaryAction as="a" href="/later" ref={anchorRef} />
;<Banner.Close ref={buttonRef} />
;<Banner.Root
  render={(props, state) => {
    expectTypeOf(state.variant).toEqualTypeOf<'critical' | 'info' | 'success' | 'upsell' | 'warning'>()
    expectTypeOf(state.hideTitle).toEqualTypeOf<boolean>()
    expectTypeOf(state.hasActions).toEqualTypeOf<boolean>()
    return <section {...props} />
  }}
/>

const CustomLink = React.forwardRef<HTMLAnchorElement, {to: string} & React.ComponentPropsWithoutRef<'a'>>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

;<Banner.PrimaryAction as={CustomLink} to="/continue" ref={anchorRef} />
;<Banner.Content as={CustomLink} to="/content" ref={anchorRef} />

function WrappedTitle(props: BannerTitleProps<'h3'>) {
  return <Banner.Title {...props} />
}

;<WrappedTitle as="h3" ref={headingRef} />

// @ts-expect-error Custom component required props must be supplied.
;<Banner.PrimaryAction as={CustomLink} />
// @ts-expect-error The selected anchor requires an anchor ref.
;<Banner.PrimaryAction as="a" ref={buttonRef} />
// @ts-expect-error The default button does not accept an anchor ref.
;<Banner.Close ref={anchorRef} />
// @ts-expect-error The selected div does not accept a button ref.
;<Banner.Root as="div" ref={buttonRef} />
// @ts-expect-error A title must remain a heading through as.
;<Banner.Title as="span" />
// @ts-expect-error as and render are mutually exclusive.
;<Banner.Content as="article" render={<div />} />
// @ts-expect-error as and render are mutually exclusive for configured Banner too.
;<Banner as="article" title="Notice" render={<section />} />
