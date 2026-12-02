import {forwardRef, type JSX} from 'react'
import type {LinkButtonProps as BaseLinkButtonProps, ButtonProps} from './types'
import {ButtonBase} from './ButtonBase'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

type LinkButtonOwnProps = BaseLinkButtonProps & ButtonProps

// `ButtonProps` already declares the global attributes and button-typed event handlers, so only the remaining
// anchor attributes are added here.
export type LinkButtonProps = LinkButtonOwnProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkButtonOwnProps>

const LinkButton = forwardRef(({children, as: Component = 'a', ...props}, forwardedRef): JSX.Element => {
  return (
    <ButtonBase as={Component} ref={forwardedRef} data-component="LinkButton" {...props}>
      {children}
    </ButtonBase>
  )
}) as PolymorphicForwardRefComponent<'a', LinkButtonOwnProps>

export {LinkButton}
