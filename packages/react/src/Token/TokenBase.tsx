import type {KeyboardEvent} from 'react'
import React from 'react'
import {clsx} from 'clsx'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import classes from './TokenBase.module.css'
import {defaultTokenSize, type TokenSizeKeys} from './constants'
import {isTokenInteractive} from './utils'

export type {TokenSizeKeys}

export interface TokenBaseProps
  extends Omit<React.HTMLProps<HTMLSpanElement | HTMLButtonElement | HTMLAnchorElement>, 'size' | 'id'> {
  /**
   * The element to render the token as
   * @default 'span'
   */
  as?: 'button' | 'a' | 'span'
  /**
   * The function that gets called when a user clicks the remove button, or keys "Backspace" or "Delete" when focused on the token
   */
  onRemove?: () => void
  /**
   * Whether the remove button should be rendered in the token
   */
  hideRemoveButton?: boolean
  /**
   * Whether the token is selected
   */
  isSelected?: boolean
  /**
   * The text label inside the token
   */
  text: React.ReactNode
  /**
   * A unique identifier that can be associated with the token
   */
  id?: number | string
  /**
   * Which size the token will be rendered at
   * @default 'medium'
   */
  size?: TokenSizeKeys
  /**
   * Whether or not the token is disabled (non-interactive).
   */
  disabled?: boolean
  /**
   * Whether the token is interactive when the interactive element is rendered by a child of the token,
   * such as a link or button with a separate remove button.
   */
  isInteractive?: boolean
}

const TokenBase = React.forwardRef<HTMLButtonElement | HTMLAnchorElement | HTMLSpanElement | undefined, TokenBaseProps>(
  (
    {
      onRemove,
      onKeyDown,
      id,
      className,
      size = defaultTokenSize,
      isSelected: _isSelected,
      isInteractive,
      as: Component = 'span',
      ...rest
    },
    forwardedRef,
  ) => {
    return (
      <Component
        onKeyDown={(event: KeyboardEvent<HTMLSpanElement & HTMLAnchorElement & HTMLButtonElement>) => {
          onKeyDown && onKeyDown(event)

          if ((event.key === 'Backspace' || event.key === 'Delete') && onRemove) {
            onRemove()
          }
        }}
        className={clsx(classes.TokenBase, className)}
        data-cursor-is-interactive={
          isInteractive ??
          isTokenInteractive({
            as: Component,
            onClick: rest.onClick,
            onFocus: rest.onFocus,
            tabIndex: rest.tabIndex,
            disabled: rest.disabled,
          })
        }
        data-size={size}
        id={id?.toString()}
        {...(Component === 'button'
          ? (rest as React.ButtonHTMLAttributes<HTMLButtonElement>)
          : Component === 'a'
            ? (rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)
            : (rest as React.HTMLAttributes<HTMLSpanElement>))}
        // TypeScript cannot resolve polymorphic ref types at compile time
        // This assertion is safe because the ref will match the actual rendered element
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={forwardedRef as any}
      />
    )
  },
) as PolymorphicForwardRefComponent<'span' | 'a' | 'button', TokenBaseProps>

export default TokenBase
