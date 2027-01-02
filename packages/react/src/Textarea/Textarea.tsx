import type {TextareaHTMLAttributes, ReactElement} from 'react'
import React, {useCallback, useEffect, useId, useRef, useState} from 'react'
import {useEffectCallback} from '../internal/hooks/useEffectCallback'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {TextInputBaseWrapper} from '../internal/components/TextInputWrapper'
import type {FormValidationStatus} from '../utils/types/FormValidationStatus'
import classes from './TextArea.module.css'
import type {WithSlotMarker} from '../utils/types'
import {AlertFillIcon} from '@primer/octicons-react'
import {getCharacterCountState, SCREEN_READER_DELAY} from '../utils/character-counter'
import {AriaStatus} from '../live-region'
import VisuallyHidden from '../_VisuallyHidden'
import visuallyHiddenClasses from '../_VisuallyHidden.module.css'
import Text from '../Text'
import {clsx} from 'clsx'

export const DEFAULT_TEXTAREA_ROWS = 7
export const DEFAULT_TEXTAREA_COLS = 30
export const DEFAULT_TEXTAREA_RESIZE = 'both'

export type TextareaProps = {
  /**
   * Apply inactive visual appearance to the Textarea
   *
   * @default false
   */
  disabled?: boolean
  /**
   * Styles the textarea to match a form validation status.
   */
  validationStatus?: FormValidationStatus
  /**
   * Whether the textarea takes the full width of its container.
   *
   * @default false
   */
  block?: boolean
  /**
   * Which directions the user can resize the textarea in.
   *
   * @default 'both'
   */
  resize?: 'none' | 'both' | 'horizontal' | 'vertical'
  /**
   * Allows the textarea to grow to fit its content
   *
   * @default false
   */
  autoSize?: boolean
  /**
   * Uses a higher-contrast background color.
   *
   * @default false
   * @deprecated Omit this prop to use the default background.
   */
  contrast?: boolean
  /**
   * The className to apply to the wrapper element
   */
  className?: string
  /**
   * The minimum height of the Textarea
   */
  minHeight?: number
  /**
   * The maximum height of the Textarea
   */
  maxHeight?: number
  /**
   * CSS styles to apply to the Textarea
   */
  style?: React.CSSProperties
  /**
   * Optional character limit for the textarea. If provided, a character counter will be displayed below the textarea.
   * When the value exceeds the limit, the textarea uses validation styling and includes the over-limit count in its
   * accessible description.
   */
  characterLimit?: number
} & TextareaHTMLAttributes<HTMLTextAreaElement>

/**
 * An accessible, native textarea component that supports validation states.
 * This component accepts all native HTML <textarea> attributes as props.
 */
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      value,
      disabled,
      required,
      validationStatus,
      rows = DEFAULT_TEXTAREA_ROWS,
      cols = DEFAULT_TEXTAREA_COLS,
      resize = DEFAULT_TEXTAREA_RESIZE,
      autoSize,
      block,
      contrast,
      className,
      minHeight,
      maxHeight,
      style,
      characterLimit,
      onChange,
      defaultValue,
      ...rest
    }: TextareaProps,
    ref,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): ReactElement<any> => {
    const characterCountId = useId()
    const characterCountStaticMessageId = useId()

    // For uncontrolled usage we track the length of the textarea's content so the
    // character counter can be derived during render rather than synced from an
    // effect (which would trigger an extra render on every keystroke). For
    // controlled usage the `value` prop is the source of truth.
    const isControlled = value !== undefined
    const [uncontrolledLength, setUncontrolledLength] = useState(() =>
      defaultValue !== undefined ? String(defaultValue).length : 0,
    )
    const currentLength = isControlled ? String(value).length : uncontrolledLength

    // The counter and validation state are derived directly from the current
    // length, so they stay in sync with the input without an extra render.
    const counter = characterLimit ? getCharacterCountState(currentLength, characterLimit) : undefined
    const isOverLimit = counter?.isOverLimit ?? false

    // Handle textarea change with character counter
    const handleTextareaChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (characterLimit && !isControlled) {
          setUncontrolledLength(e.target.value.length)
        }
        onChange?.(e)
      },
      [onChange, characterLimit, isControlled],
    )

    const isValid = isOverLimit ? 'error' : validationStatus

    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const mergedRef = useMergedRefs(textareaRef, ref)
    const syncLength = useEffectCallback(() => {
      const length = textareaRef.current?.value.length
      if (length !== undefined && length !== uncontrolledLength) setUncontrolledLength(length)
    })
    const trackLength = !isControlled && counter !== undefined

    useEffect(() => {
      const textarea = textareaRef.current
      if (!trackLength || !textarea) return

      const reconcile = () => {
        syncLength()
        // React can skip onChange if the next edit repeats the pre-reset value.
        textarea.addEventListener('input', syncLength, {once: true})
      }
      // Include text entered before hydration or before the counter was enabled.
      reconcile()

      let resetTimeout: ReturnType<typeof setTimeout>
      const handleReset = (event: Event) => {
        if (event.target !== textarea.form) return
        // The browser restores the value after dispatching the reset event.
        clearTimeout(resetTimeout)
        resetTimeout = setTimeout(reconcile, 0)
      }

      // The associated form can change without the textarea remounting.
      const root = textarea.getRootNode()
      root.addEventListener('reset', handleReset, true)
      return () => {
        clearTimeout(resetTimeout)
        root.removeEventListener('reset', handleReset, true)
        textarea.removeEventListener('input', syncLength)
      }
    }, [trackLength, syncLength])

    return (
      <>
        <TextInputBaseWrapper
          validationStatus={isValid}
          disabled={disabled}
          block={block}
          contrast={contrast}
          className={className}
        >
          <textarea
            value={value}
            defaultValue={defaultValue}
            data-component="Textarea"
            data-resize={resize}
            data-auto-size={autoSize || undefined}
            aria-required={required}
            aria-invalid={isValid === 'error' ? 'true' : 'false'}
            ref={mergedRef}
            disabled={disabled}
            rows={rows}
            cols={cols}
            className={classes.TextArea}
            onChange={handleTextareaChange}
            style={{
              minHeight,
              maxHeight,
              ...style,
            }}
            {...rest}
            aria-describedby={
              characterLimit
                ? [characterCountStaticMessageId, rest['aria-describedby'], isOverLimit ? characterCountId : undefined]
                    .filter(Boolean)
                    .join(' ')
                : rest['aria-describedby']
            }
          />
        </TextInputBaseWrapper>
        {characterLimit && (
          <>
            {/* The remaining-count message is derived in render and announced
                (debounced) by AriaStatus via a shared live region, so it never
                triggers an extra React commit while typing. */}
            <AriaStatus
              announceOnShow={false}
              delayMs={SCREEN_READER_DELAY}
              className={visuallyHiddenClasses.InternalVisuallyHidden}
            >
              {counter?.message}
            </AriaStatus>
            <VisuallyHidden id={characterCountStaticMessageId}>
              You can enter up to {characterLimit} {characterLimit === 1 ? 'character' : 'characters'}
            </VisuallyHidden>
            <Text
              aria-hidden="true"
              id={characterCountId}
              size="small"
              className={clsx(classes.CharacterCounter, isOverLimit && classes['CharacterCounter--error'])}
            >
              {isOverLimit && <AlertFillIcon size={16} />}
              {counter?.message}
            </Text>
          </>
        )}
      </>
    )
  },
)

Textarea.displayName = 'Textarea'
;(Textarea as WithSlotMarker<typeof Textarea>).__SLOT__ = Symbol('Textarea')

export default Textarea as WithSlotMarker<typeof Textarea>
