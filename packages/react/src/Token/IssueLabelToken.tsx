import type {MouseEventHandler} from 'react'
import {forwardRef, useMemo} from 'react'
import type {TokenBaseProps} from './TokenBase'
import TokenBase from './TokenBase'
import {defaultTokenSize} from './constants'
import {isTokenInteractive} from './utils'
import RemoveTokenButton from './_RemoveTokenButton'
import {parseToHsla, parseToRgba} from 'color2k'
import TokenTextContainer from './_TokenTextContainer'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import classes from './IssueLabelToken.module.css'
import {clsx} from 'clsx'

/**
 * @deprecated Use `IssueLabel` from `@primer/react/experimental` instead.
 */
export interface IssueLabelTokenProps extends TokenBaseProps {
  /**
   * The color that corresponds to the label
   * @default '#999'
   */
  fillColor?: string
}

/**
 * @deprecated Use `IssueLabel` from `@primer/react/experimental` instead.
 * `fillColor` carries over (as a `#hex` value). `IssueLabel` also accepts a `variant` for preset colors and
 * renders a `span`, `a` (with `href`) or `button` (with `onClick`) based on the props provided.
 * It has no `text`, `size`, `isSelected`, `onRemove` or `hideRemoveButton` props: pass the label text as `children`
 * and render your own remove control if one is needed. `id` is forwarded to the root element, so convert numeric ids to strings.
 *
 * Not drop-in replaceable:
 * - `TextInputWithTokens` passes `text` and `onRemove` (not `children`) to its `tokenComponent`, so passing `IssueLabel`
 *   there directly renders an empty label with no removal. Migrating that usage needs an adapter component that renders
 *   `text` as children and its own remove control.
 * - `IssueLabel` does not accept a `ref`. Consumers that rely on a ref to `IssueLabelToken` must wrap `IssueLabel` in an element they can ref.
 */
const IssueLabelToken = forwardRef((props, forwardedRef) => {
  const {
    as,
    fillColor = '#999',
    onRemove,
    id,
    isSelected,
    text,
    size = defaultTokenSize,
    hideRemoveButton,
    href,
    onClick,
    className,
    ...rest
  } = props
  const interactiveTokenProps = {
    as,
    href,
    onClick,
  }

  const hasMultipleActionTargets = isTokenInteractive(props) && Boolean(onRemove) && !hideRemoveButton
  // When the token renders its own link or button, the remove control is a sibling and must stay keyboard focusable.
  const hasSeparateRemoveButton = hasMultipleActionTargets && (as === 'a' || as === 'button')
  const onRemoveClick: MouseEventHandler = e => {
    e.stopPropagation()
    if (!props.disabled) onRemove && onRemove()
  }

  const customProperties: React.CSSProperties = useMemo(() => {
    const [r, g, b] = parseToRgba(fillColor)
    const [h, s, l] = parseToHsla(fillColor)

    return {
      '--label-r': String(r),
      '--label-g': String(g),
      '--label-b': String(b),
      '--label-h': String(Math.round(h)),
      '--label-s': String(Math.round(s * 100)),
      '--label-l': String(Math.round(l * 100)),
    } as React.CSSProperties
  }, [fillColor])

  return (
    <TokenBase
      onRemove={onRemove}
      id={id?.toString()}
      isSelected={isSelected}
      className={clsx(classes.IssueLabel, className)}
      text={text}
      size={size}
      style={customProperties}
      data-has-remove-button={!hideRemoveButton && !!onRemove}
      data-selected={isSelected}
      {...(!hasMultipleActionTargets ? interactiveTokenProps : {})}
      {...rest}
      ref={forwardedRef}
    >
      <TokenTextContainer {...(hasMultipleActionTargets ? interactiveTokenProps : {})}>{text}</TokenTextContainer>
      {!hideRemoveButton && onRemove ? (
        <RemoveTokenButton
          borderOffset={1}
          onClick={onRemoveClick}
          size={size}
          aria-label={hasSeparateRemoveButton && typeof text === 'string' ? `Remove ${text}` : undefined}
          aria-hidden={props.disabled || (hasMultipleActionTargets && !hasSeparateRemoveButton) ? 'true' : 'false'}
          isParentInteractive={props.disabled || (isTokenInteractive(props) && !hasSeparateRemoveButton)}
          data-has-multiple-action-targets={hasMultipleActionTargets}
          className={classes.RemoveButton}
        />
      ) : null}
    </TokenBase>
  )
}) as PolymorphicForwardRefComponent<'span' | 'a' | 'button', IssueLabelTokenProps>
IssueLabelToken.displayName = 'IssueLabelToken'
export default IssueLabelToken
