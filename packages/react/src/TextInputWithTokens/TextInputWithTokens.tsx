import {FocusKeys} from '@primer/behaviors'
import {isFocusable} from '@primer/behaviors/utils'
import type {FocusEventHandler, KeyboardEventHandler, MouseEventHandler, RefObject} from 'react'
import React, {useEffect, useRef, useState} from 'react'
import {isValidElementType} from 'react-is'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {useFocusZone} from '../hooks/useFocusZone'
import {useId} from '../hooks/useId'
import Text from '../Text'
import type {TextInputProps} from '../TextInput'
import Token from '../Token/Token'
import type {TokenSizeKeys} from '../Token/TokenBase'
import VisuallyHidden from '../_VisuallyHidden'

import type {TextInputSizes} from '../internal/components/TextInputWrapper'
import TextInputWrapper from '../internal/components/TextInputWrapper'
import UnstyledTextInput from '../internal/components/UnstyledTextInput'
import TextInputInnerVisualSlot from '../internal/components/TextInputInnerVisualSlot'
import styles from './TextInputWithTokens.module.css'
import {clsx} from 'clsx'
import {AlertFillIcon} from '@primer/octicons-react'
import {getCharacterCountState, SCREEN_READER_DELAY} from '../utils/character-counter'
import {AriaStatus} from '../live-region'
import visuallyHiddenClasses from '../_VisuallyHidden.module.css'
import type {WithSlotMarker} from '../utils/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyReactComponent = React.ComponentType<React.PropsWithChildren<any>>

/**
 * @deprecated
 */
export type TextInputWithTokensProps<TokenComponentType extends AnyReactComponent = typeof Token> = {
  /**
   * The array of tokens to render
   */
  tokens: TokenComponentType extends React.ComponentType<React.PropsWithChildren<infer TokenProps>>
    ? TokenProps[]
    : never
  /**
   * The function that gets called when a token is removed
   */
  onTokenRemove: (tokenId: string | number) => void
  /**
   * The component used to render each token
   *
   * @default Token
   */
  tokenComponent?: TokenComponentType
  /**
   * The maximum height of the component. If the content in the input exceeds this height, it will scroll vertically
   */
  maxHeight?: React.CSSProperties['maxHeight']
  /**
   * Whether tokens should render inline horizontally. By default, tokens wrap to new lines.
   *
   * @default false
   */
  preventTokenWrapping?: boolean
  /**
   * The size of the tokens and text input
   *
   * @default 'xlarge'
   */
  size?: TokenSizeKeys
  /**
   * Whether the remove buttons should be hidden in the tokens
   *
   * @default false
   */
  hideTokenRemoveButtons?: boolean
  /**
   * The number of tokens to display before truncating
   */
  visibleTokenCount?: number
} & Omit<TextInputProps, 'size'>

const interactiveSelector = 'a[href], button, input, select, textarea, [tabindex]'

const overflowCountClassMap: Record<TokenSizeKeys, string> = {
  small: styles.OverflowCountSmall,
  medium: styles.OverflowCountMedium,
  large: styles.OverflowCountLarge,
  xlarge: styles.OverflowCountXLarge,
}

// using forwardRef is important so that other components (ex. Autocomplete) can use the ref
function TextInputWithTokensInnerComponent<TokenComponentType extends AnyReactComponent>(
  {
    icon: IconComponent,
    leadingVisual: LeadingVisual,
    trailingVisual: TrailingVisual,
    loading,
    loaderPosition = 'auto',
    loaderText = 'Loading',
    monospace,
    trailingAction,
    characterLimit,
    contrast,
    className,
    block,
    disabled,
    tokens,
    onTokenRemove,
    tokenComponent: TokenComponent = Token,
    preventTokenWrapping = false,
    size = 'xlarge',
    hideTokenRemoveButtons = false,
    maxHeight,
    width: widthProp,
    minWidth: minWidthProp,
    maxWidth: maxWidthProp,
    validationStatus,
    variant: variantProp, // deprecated. use `size` instead
    visibleTokenCount,
    style,
    ...rest
  }: TextInputWithTokensProps<TokenComponentType | typeof Token>,
  forwardedRef: React.ForwardedRef<HTMLInputElement>,
) {
  const {onBlur, onFocus, onKeyDown, onChange, 'aria-describedby': ariaDescribedByProp, role, ...inputPropsRest} = rest

  const ref = useRef<HTMLInputElement>(null)
  const mergedRef = useMergedRefs(forwardedRef, ref)
  const wrapperRef = useRef<HTMLElement>(null)

  const selectedValuesDescriptionId = useId()
  const loadingId = useId()
  const characterCountId = useId()
  const characterCountStaticMessageId = useId()

  const {value, defaultValue} = inputPropsRest
  // For uncontrolled usage, track the typed text's length so the counter is derived during render
  const isControlled = value !== undefined
  const [uncontrolledLength, setUncontrolledLength] = useState(() =>
    defaultValue !== undefined ? String(defaultValue).length : 0,
  )
  const currentLength = isControlled ? String(value).length : uncontrolledLength
  const counter = characterLimit ? getCharacterCountState(currentLength, characterLimit) : undefined
  const isOverLimit = counter?.isOverLimit ?? false
  const inputValidationStatus = isOverLimit ? 'error' : validationStatus
  const [selectedTokenIndex, setSelectedTokenIndex] = useState<number | undefined>()
  const [isInputFocused, setIsInputFocused] = useState(false)
  const [tokensAreTruncated, setTokensAreTruncated] = useState<boolean>(Boolean(visibleTokenCount))
  const selectedTokenTexts = tokens
    .map(token => {
      if ('text' in token && typeof token.text === 'string' && token.text.trim().length) {
        return token.text
      }

      return null
    })
    .filter((tokenText): tokenText is string => tokenText !== null)
  const selectedValuesDescription = selectedTokenTexts.length ? `Selected: ${selectedTokenTexts.join(', ')}` : ''
  const shouldExposeSelectedValuesDescription = role === 'combobox' && Boolean(selectedValuesDescription)
  const ariaDescribedBy = [
    characterLimit ? characterCountStaticMessageId : undefined,
    ariaDescribedByProp,
    shouldExposeSelectedValuesDescription ? selectedValuesDescriptionId : undefined,
    loading ? loadingId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

  const {containerRef} = useFocusZone(
    {
      focusOutBehavior: 'wrap',
      bindKeys: FocusKeys.ArrowHorizontal | FocusKeys.HomeAndEnd,
      focusableElementFilter: element => {
        return !element.getAttributeNames().includes('aria-hidden')
      },
      getNextFocusable: direction => {
        if (!selectedTokenIndex && selectedTokenIndex !== 0) {
          return undefined
        }

        let nextIndex = selectedTokenIndex + 1 // "+ 1" accounts for the first element: the text input

        if (direction === 'next') {
          nextIndex += 1
        }

        if (direction === 'previous') {
          nextIndex -= 1
        }

        if (nextIndex > tokens.length || nextIndex < 1) {
          return ref.current || undefined
        }

        return containerRef.current?.children[nextIndex] as HTMLElement
      },
    },
    [selectedTokenIndex],
  )

  const handleTokenRemove = (tokenId: string | number) => {
    onTokenRemove(tokenId)

    // HACK: wait a tick for the token node to be removed from the DOM
    setTimeout(() => {
      const nextElementToFocus = containerRef.current?.children[selectedTokenIndex || 0] as HTMLElement | undefined

      // when removing the first token by keying "Backspace" or "Delete",
      // `nextFocusableElement` is the div that wraps the input
      const firstFocusable =
        nextElementToFocus && isFocusable(nextElementToFocus)
          ? nextElementToFocus
          : (Array.from(containerRef.current?.children || []) as HTMLElement[]).find(el => isFocusable(el))

      if (firstFocusable) {
        firstFocusable.focus()
      } else {
        // if there are no tokens left, focus the input
        ref.current?.focus()
      }
    }, 0)
  }

  const handleTokenFocus: (tokenIndex: number) => FocusEventHandler = tokenIndex => () => {
    if (!disabled) setSelectedTokenIndex(tokenIndex)
  }

  const handleTokenBlur: FocusEventHandler = () => {
    setSelectedTokenIndex(undefined)
  }

  const handleTokenKeyUp: KeyboardEventHandler = event => {
    if (event.key === 'Escape') {
      ref.current?.focus()
    }
  }

  const handleInputFocus: FocusEventHandler<HTMLInputElement> = event => {
    setIsInputFocused(true)
    onFocus && onFocus(event)
    setSelectedTokenIndex(undefined)
    visibleTokenCount && setTokensAreTruncated(false)
  }

  const handleInputBlur: FocusEventHandler<HTMLInputElement> = event => {
    setIsInputFocused(false)
    onBlur && onBlur(event)
  }

  // HACK: wait a tick and check the focused element before hiding truncated tokens. This keeps the tokens
  // visible while focus moves between the input, tokens and trailing action, but hides them once it leaves
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || !visibleTokenCount) return
    const pending: {timeout?: ReturnType<typeof setTimeout>} = {}
    const handleFocusOut = () => {
      clearTimeout(pending.timeout)
      pending.timeout = setTimeout(() => {
        if (!wrapper.contains(document.activeElement)) {
          setTokensAreTruncated(true)
        }
      }, 0)
    }
    wrapper.addEventListener('focusout', handleFocusOut)
    return () => {
      clearTimeout(pending.timeout)
      wrapper.removeEventListener('focusout', handleFocusOut)
    }
  }, [visibleTokenCount])

  const handleInputChange: React.ChangeEventHandler<HTMLInputElement> = event => {
    if (characterLimit && !isControlled) {
      setUncontrolledLength(event.target.value.length)
    }
    onChange?.(event)
  }

  const handleInputKeyDown: KeyboardEventHandler<HTMLInputElement> = e => {
    if (onKeyDown) {
      onKeyDown(e)
    }

    if (ref.current?.value) {
      return
    }

    const lastToken = tokens[tokens.length - 1]

    if (e.key === 'Backspace' && lastToken) {
      handleTokenRemove(lastToken.id)

      if (ref.current) {
        // TODO: eliminate the first hack by making changes to the Autocomplete component
        //
        // HACKS:
        // 1. Directly setting `ref.current.value` instead of updating state because the autocomplete
        //    highlight behavior doesn't work correctly if we update the value with a setState action in onChange
        // 2. Adding an extra space so that when I backspace, it doesn't delete the last letter
        ref.current.value = `${lastToken.text} `
        if (characterLimit && !isControlled) setUncontrolledLength(ref.current.value.length)
      }

      // HACK: for some reason we need to wait a tick for `.select()` to work
      setTimeout(() => {
        ref.current?.select()
      }, 0)
    }
  }

  // Clicks on a control inside the wrapper, such as the trailing action, keep the focus that control set
  const focusInput: MouseEventHandler = event => {
    const control = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
    if (control && control !== ref.current && event.currentTarget.contains(control)) return
    ref.current?.focus()
  }

  const preventTokenClickPropagation: MouseEventHandler = event => {
    event.stopPropagation()
  }

  const visibleTokens = tokensAreTruncated ? tokens.slice(0, visibleTokenCount) : tokens
  const inputSizeMap: Record<TokenSizeKeys, TextInputSizes> = {
    small: 'small',
    medium: 'small',
    large: 'medium',
    xlarge: 'medium',
  }
  const showLeadingLoadingIndicator =
    loading && (loaderPosition === 'leading' || Boolean(LeadingVisual && loaderPosition !== 'trailing'))
  const showTrailingLoadingIndicator =
    loading && (loaderPosition === 'trailing' || (loaderPosition === 'auto' && !LeadingVisual))

  return (
    <>
      <TextInputWrapper
        block={block}
        contrast={contrast}
        disabled={disabled}
        monospace={monospace}
        hasLeadingVisual={Boolean(LeadingVisual || showLeadingLoadingIndicator)}
        hasTrailingVisual={Boolean(TrailingVisual || showTrailingLoadingIndicator)}
        hasTrailingAction={Boolean(trailingAction)}
        isInputFocused={isInputFocused}
        width={widthProp}
        minWidth={minWidthProp}
        maxWidth={maxWidthProp}
        size={inputSizeMap[size]}
        validationStatus={inputValidationStatus}
        variant={variantProp} // deprecated. use `size` prop instead
        onClick={focusInput}
        ref={wrapperRef}
        data-token-wrapping={Boolean(preventTokenWrapping || maxHeight) || undefined}
        className={clsx(className, styles.TextInputWrapper)}
        style={maxHeight ? {maxHeight, ...style} : style}
        data-component="TextInputWithTokens"
      >
        {IconComponent && !LeadingVisual && (
          <IconComponent className="TextInput-icon" data-component="TextInputWithTokens.Icon" />
        )}
        <TextInputInnerVisualSlot
          hasLoadingIndicator={typeof loading === 'boolean'}
          visualPosition="leading"
          showLoadingIndicator={showLeadingLoadingIndicator}
          componentPrefix="TextInputWithTokens"
        >
          {typeof LeadingVisual !== 'string' && isValidElementType(LeadingVisual) ? <LeadingVisual /> : LeadingVisual}
        </TextInputInnerVisualSlot>
        <div
          ref={containerRef as RefObject<HTMLDivElement>}
          className={styles.Container}
          data-prevent-token-wrapping={preventTokenWrapping}
        >
          <div className={styles.InputWrapper}>
            <UnstyledTextInput
              ref={mergedRef}
              disabled={disabled}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              onKeyDown={handleInputKeyDown}
              type="text"
              className={styles.UnstyledTextInput}
              aria-invalid={inputValidationStatus === 'error' ? 'true' : 'false'}
              onChange={handleInputChange}
              role={role}
              aria-describedby={ariaDescribedBy || undefined}
              data-component="TextInputWithTokens.Input"
              {...inputPropsRest}
            />
            {shouldExposeSelectedValuesDescription ? (
              <VisuallyHidden id={selectedValuesDescriptionId}>{selectedValuesDescription}</VisuallyHidden>
            ) : null}
            {loading ? <VisuallyHidden id={loadingId}>{loaderText}</VisuallyHidden> : null}
          </div>
          {visibleTokens.map(({id, ...tokenRest}, i) => (
            <TokenComponent
              disabled={disabled}
              key={id}
              onFocus={handleTokenFocus(i)}
              onBlur={handleTokenBlur}
              onKeyUp={handleTokenKeyUp}
              onClick={preventTokenClickPropagation}
              isSelected={selectedTokenIndex === i}
              onRemove={() => {
                handleTokenRemove(id)
              }}
              hideRemoveButton={disabled || hideTokenRemoveButtons}
              size={size}
              tabIndex={0}
              data-component="TextInputWithTokens.Token"
              {...tokenRest}
            />
          ))}
          {tokensAreTruncated && tokens.length - visibleTokens.length ? (
            <Text className={overflowCountClassMap[size]} data-component="TextInputWithTokens.OverflowCount">
              +{tokens.length - visibleTokens.length}
            </Text>
          ) : null}
        </div>
        <TextInputInnerVisualSlot
          hasLoadingIndicator={typeof loading === 'boolean'}
          visualPosition="trailing"
          showLoadingIndicator={showTrailingLoadingIndicator}
          componentPrefix="TextInputWithTokens"
        >
          {typeof TrailingVisual !== 'string' && isValidElementType(TrailingVisual) ? (
            <TrailingVisual />
          ) : (
            TrailingVisual
          )}
        </TextInputInnerVisualSlot>
        {trailingAction}
      </TextInputWrapper>
      {characterLimit ? (
        <>
          {/* The remaining-count message is derived in render and announced (debounced) by AriaStatus via a shared
              live region, so it never triggers an extra React commit while typing. */}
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
            className={clsx(styles.CharacterCounter, isOverLimit && styles['CharacterCounter--error'])}
            data-component="TextInputWithTokens.CharacterCounter"
          >
            {isOverLimit && <AlertFillIcon size={16} />}
            {counter?.message}
          </Text>
        </>
      ) : null}
    </>
  )
}

const TextInputWithTokens = React.forwardRef(TextInputWithTokensInnerComponent)

TextInputWithTokens.displayName = 'TextInputWithTokens'
;(TextInputWithTokens as WithSlotMarker<typeof TextInputWithTokens>).__SLOT__ = Symbol('TextInputWithTokens')

/**
 * @deprecated
 */
export default TextInputWithTokens as WithSlotMarker<typeof TextInputWithTokens>
