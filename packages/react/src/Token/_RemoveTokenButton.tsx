import type React from 'react'
import {XIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import type {TokenSizeKeys} from './TokenBase'
import {defaultTokenSize} from './constants'

import classes from './_RemoveTokenButton.module.css'

interface TokenButtonProps {
  borderOffset?: number
  size?: TokenSizeKeys
  isParentInteractive?: boolean
}

type RemoveTokenButtonProps = TokenButtonProps &
  Omit<React.HTMLProps<HTMLSpanElement | HTMLButtonElement>, 'size' | 'ref'>

const RemoveTokenButton = ({
  'aria-label': ariaLabel,
  isParentInteractive,
  size = defaultTokenSize,
  className,
  borderOffset = 0,
  as: _as,
  children: _children,
  ...rest
}: React.PropsWithChildren<RemoveTokenButtonProps & {as?: React.ElementType}>) => {
  const style: React.CSSProperties = {
    position: 'relative',
    insetInlineStart: borderOffset,
    top: -borderOffset,
  }

  if (isParentInteractive) {
    return (
      <span
        {...rest}
        tabIndex={-1}
        aria-label={ariaLabel}
        data-size={size}
        className={clsx(classes.TokenButton, className)}
        style={style}
      >
        <XIcon size={size === 'small' || size === 'medium' ? 12 : 16} />
      </span>
    )
  }

  return (
    <button
      {...rest}
      aria-label={ariaLabel ?? 'Remove token'}
      data-size={size}
      className={clsx(classes.TokenButton, className)}
      style={style}
      type="button"
    >
      <XIcon size={size === 'small' || size === 'medium' ? 12 : 16} />
    </button>
  )
}

export default RemoveTokenButton
