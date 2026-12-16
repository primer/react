import React, {type ComponentProps} from 'react'
import type {FormValidationStatus} from '../../utils/types/FormValidationStatus'
import {clsx} from 'clsx'

import styles from './TextInputWrapper.module.css'

export type TextInputSizes = 'small' | 'medium' | 'large'

type StyledTextInputBaseWrapperProps = {
  /**
   * Whether the input takes the full width of its container.
   *
   * @default false
   */
  block?: boolean
  /**
   * Uses a higher-contrast background color.
   *
   * @default false
   * @deprecated Omit this prop to use the default background.
   */
  contrast?: boolean
  /**
   * Whether the input is disabled.
   *
   * @default false
   */
  disabled?: boolean
  hasTrailingAction?: boolean
  isInputFocused?: boolean
  /**
   * Whether the input text uses a monospace font.
   *
   * @default false
   */
  monospace?: boolean
  /**
   * Styles the input to match a form validation status.
   */
  validationStatus?: FormValidationStatus
  /**
   * Creates a smaller or larger input than the default.
   *
   * @deprecated Use `size` prop instead
   */
  variant?: TextInputSizes
  /**
   * Creates a smaller or larger input than the default.
   */
  size?: TextInputSizes
  /**
   * Class name applied to the wrapper element.
   */
  className?: string
  style?: React.CSSProperties
  onClick?: React.MouseEventHandler
  children?: React.ReactNode
  /** @internal */
  renderWrapper?: (props: React.ComponentPropsWithRef<'span'>) => React.ReactElement
  /**
   * Sets the width of the input.
   *
   * @deprecated Update `width` using CSS modules or style.
   */
  width?: string | number
  /**
   * Sets the minimum width of the input.
   *
   * @deprecated Update `min-width` using CSS modules or style.
   */
  minWidth?: string | number
  /**
   * Sets the maximum width of the input.
   *
   * @deprecated Update `max-width` using CSS modules or style.
   */
  maxWidth?: string | number
}

type StyledTextInputWrapperProps = {
  hasLeadingVisual?: boolean
  hasTrailingVisual?: boolean
} & StyledTextInputBaseWrapperProps

export const TextInputBaseWrapper = React.forwardRef<HTMLElement, StyledTextInputWrapperProps>(
  function TextInputBaseWrapper(
    {
      className,
      style,
      variant,
      size,
      isInputFocused,
      hasTrailingAction,
      validationStatus,
      disabled,
      contrast,
      monospace,
      block,
      width,
      minWidth,
      maxWidth,
      renderWrapper,
      ...restProps
    },
    forwardRef,
  ) {
    const memoizedStyle = React.useMemo(() => {
      return {
        ...(width ? {width} : {}),
        ...(minWidth ? {minWidth} : {}),
        ...(maxWidth ? {maxWidth} : {}),
        ...style,
      }
    }, [width, minWidth, maxWidth, style])

    const wrapperProps = {
      ref: forwardRef,
      className: clsx(className, styles.TextInputBaseWrapper),
      'data-block': block || undefined,
      'data-contrast': contrast || undefined,
      'data-disabled': disabled || undefined,
      'data-focused': isInputFocused || undefined,
      'data-monospace': monospace || undefined,
      'data-size': size || undefined,
      'data-trailing-action': hasTrailingAction || undefined,
      'data-no-trailing-action': hasTrailingAction ? undefined : true,
      'data-validation': validationStatus || undefined,
      'data-variant': variant || undefined,
      style: memoizedStyle,
    }
    return renderWrapper ? (
      renderWrapper({...wrapperProps, ...restProps})
    ) : (
      <span {...wrapperProps} data-component="TextInput" {...restProps} />
    )
  },
)
TextInputBaseWrapper.displayName = 'TextInputBaseWrapper'

export const TextInputWrapper = React.forwardRef<HTMLElement, StyledBaseWrapperProps>(function TextInputWrapper(
  {className, hasLeadingVisual, hasTrailingVisual, ...restProps},
  forwardRef,
) {
  return (
    <TextInputBaseWrapper
      ref={forwardRef}
      className={clsx(className, styles.TextInputWrapper)}
      data-leading-visual={hasLeadingVisual || undefined}
      data-no-leading-visual={hasLeadingVisual ? undefined : true}
      data-trailing-visual={hasTrailingVisual || undefined}
      data-no-trailing-visual={hasTrailingVisual ? undefined : true}
      {...restProps}
    />
  )
})

export type StyledBaseWrapperProps = ComponentProps<typeof TextInputBaseWrapper>
export type StyledWrapperProps = ComponentProps<typeof TextInputWrapper>
export default TextInputWrapper
