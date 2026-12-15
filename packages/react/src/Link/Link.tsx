import {clsx} from 'clsx'
import React, {type ForwardedRef, type ElementRef} from 'react'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import {useFunctionClassNameWarning} from '../internal/hooks/useFunctionClassNameWarning'
import {useMergedRefs} from '../hooks'
import classes from './Link.module.css'
import type {ComponentProps} from '../utils/types'
import {type PolymorphicProps, fixedForwardRef} from '../utils/modern-polymorphic'

type StyledLinkProps<As extends React.ElementType = 'a'> = {
  as?: As
  /**
   * Has no effect. Use CSS modules to style the hover color instead.
   *
   * @deprecated use CSS modules to style hover color
   */
  hoverColor?: string
  /**
   * Uses a less prominent shade for Link color, and the default link shade on hover.
   *
   * @default false
   */
  muted?: boolean
  /**
   * Set to true for links adjacent to text, underlining them for clear visibility and improved accessibility.
   *
   * @default false
   */
  inline?: boolean
}

export const UnwrappedLink = <As extends React.ElementType = 'a'>(
  props: PolymorphicProps<As, 'a', StyledLinkProps>,
  ref: ForwardedRef<unknown>,
) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const {as: Component = 'a', className, inline, muted, hoverColor: _hoverColor, ...restProps} = props
  const innerRef = React.useRef<ElementRef<As>>(null)
  const mergedRef = useMergedRefs(ref, innerRef)
  useFunctionClassNameWarning('Link', className)

  useDevOnlyEffect(() => {
    if (
      innerRef.current &&
      !(innerRef.current instanceof HTMLButtonElement) &&
      !(innerRef.current instanceof HTMLAnchorElement)
    ) {
      // eslint-disable-next-line no-console
      console.error(
        'Error: Found `Link` component that renders an inaccessible element',
        innerRef.current,
        'Please ensure `Link` always renders as <a> or <button>',
      )
    }
  }, [innerRef])

  return (
    <Component
      className={clsx(className, classes.Link)}
      data-component="Link"
      data-muted={muted}
      data-inline={inline}
      {...restProps}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={mergedRef as any}
    />
  )
}

// The first signature requires a string `className`. The deprecated one keeps a function `className` from a custom `as`
// component compiling until the next major, and comes last so `LinkProps` is unchanged
type LinkComponent = {
  <As extends React.ElementType = 'a'>(
    props: PolymorphicProps<As, 'a', StyledLinkProps> & {
      /**
       * Class name(s) for custom styling.
       */
      className?: string
    } & React.RefAttributes<unknown>,
  ): React.ReactNode
  /**
   * @deprecated A function `className` is ignored. Pass a string instead. Function values will be a type error in the next major version.
   */
  <As extends React.ElementType = 'a'>(
    props: PolymorphicProps<As, 'a', StyledLinkProps> & React.RefAttributes<unknown>,
  ): React.ReactNode
}

const LinkComponent = fixedForwardRef(UnwrappedLink) as LinkComponent

const Link = Object.assign(LinkComponent, {displayName: 'Link'})

export type LinkProps = ComponentProps<typeof Link>
export default Link
