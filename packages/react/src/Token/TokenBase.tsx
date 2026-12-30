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
   * Called when the user clicks the remove button or presses Backspace or Delete
   * on the focused token. Calling event.preventDefault() in onKeyDown cancels
   * keyboard removal.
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
      as: Component = 'span',
      ...rest
    },
    forwardedRef,
  ) => {
    return (
      <Component
        onKeyDown={(event: KeyboardEvent<HTMLSpanElement & HTMLAnchorElement & HTMLButtonElement>) => {
          onKeyDown && onKeyDown(event)

          if (event.defaultPrevented) {
            return
          }

          if ((event.key === 'Backspace' || event.key === 'Delete') && onRemove) {
            onRemove()
          }
        }}
        className={clsx(classes.TokenBase, className)}
        data-cursor-is-interactive={isTokenInteractive({
          as: Component,
          onClick: rest.onClick,
          onFocus: rest.onFocus,
          tabIndex: rest.tabIndex,
          disabled: rest.disabled,
        })}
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
