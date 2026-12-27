import type {MouseEventHandler} from 'react'
import type React from 'react'
import {forwardRef} from 'react'
import type {TokenBaseProps} from './TokenBase'
import TokenBase from './TokenBase'
import {defaultTokenSize} from './constants'
import {isTokenInteractive} from './utils'
import RemoveTokenButton from './_RemoveTokenButton'
import TokenTextContainer from './_TokenTextContainer'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import VisuallyHidden from '../_VisuallyHidden'

import classes from './Token.module.css'
import {clsx} from 'clsx'

// Omitting onResize and onResizeCapture because seems like React 18 types includes these menthod in the expansion but React 17 doesn't.
// TODO: This is a temporary solution until we figure out why these methods are causing type errors.
export interface TokenProps extends TokenBaseProps {
  /**
   * A component that renders before the token text. It is not rendered when `size` is `'small'`.
   */
  leadingVisual?: React.ElementType
}

const tokenBorderWidthPx = 1

const LeadingVisualContainer: React.FC<React.PropsWithChildren<Pick<TokenBaseProps, 'size'>>> = ({children, size}) => (
  <div
    className={clsx(classes.LeadingVisualContainer, {
      [classes.LargeLeadingVisual]: size && ['large', 'xlarge'].includes(size),
    })}
  >
    {children}
  </div>
)

const Token = forwardRef((props, forwardedRef) => {
  const {
    as,
    onRemove,
    id,
    leadingVisual: LeadingVisual,
    text,
    size = defaultTokenSize,
    hideRemoveButton,
    href,
    onClick,
    className,
    style,
    ...rest
  } = props
  const hasMultipleActionTargets = isTokenInteractive(props) && Boolean(onRemove) && !hideRemoveButton
  // When the token renders its own link or button, the remove control is a sibling and must stay keyboard focusable.
  const hasSeparateRemoveButton = hasMultipleActionTargets && (as === 'a' || as === 'button')
  const onRemoveClick: MouseEventHandler = e => {
    e.stopPropagation()
    onRemove && onRemove()
  }
  const interactiveTokenProps = {
    as,
    href,
    onClick,
  }
  // With a separate remove button the link or button is the inner element, so its remaining attributes
  // (target, type, rel, aria-*, tabIndex, ...) belong there instead of on the wrapper span.
  const {onKeyDown, ...separateInteractiveRest} = rest
  const separateInteractiveProps = hasSeparateRemoveButton ? separateInteractiveRest : {}
  return (
    <TokenBase
      onRemove={onRemove}
      id={id?.toString()}
      className={clsx(className, classes.Token)}
      text={text}
      size={size}
      data-is-selected={props.isSelected}
      data-is-remove-btn={!(hideRemoveButton || !onRemove)}
      {...(!hasMultipleActionTargets ? interactiveTokenProps : {})}
      isInteractive={isTokenInteractive(props)}
      {...(hasSeparateRemoveButton ? {onKeyDown} : rest)}
      ref={forwardedRef}
      style={{borderWidth: `${tokenBorderWidthPx}px`, ...style}}
    >
      {LeadingVisual && size !== 'small' ? (
        <LeadingVisualContainer size={size}>
          <LeadingVisual />
        </LeadingVisualContainer>
      ) : null}
      <TokenTextContainer {...(hasMultipleActionTargets ? interactiveTokenProps : {})} {...separateInteractiveProps}>
        {text}
        {onRemove && <VisuallyHidden> (press backspace or delete to remove)</VisuallyHidden>}
      </TokenTextContainer>

      {!hideRemoveButton && onRemove ? (
        <RemoveTokenButton
          borderOffset={tokenBorderWidthPx}
          onClick={onRemoveClick}
          size={size}
          isParentInteractive={isTokenInteractive(props) && !hasSeparateRemoveButton}
          aria-label={hasSeparateRemoveButton && typeof text === 'string' ? `Remove ${text}` : undefined}
          aria-hidden={hasMultipleActionTargets && !hasSeparateRemoveButton ? 'true' : 'false'}
        />
      ) : null}
    </TokenBase>
  )
}) as PolymorphicForwardRefComponent<'a' | 'button' | 'span', TokenProps>
Token.displayName = 'Token'
export default Token
