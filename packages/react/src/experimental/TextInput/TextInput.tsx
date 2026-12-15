import React from 'react'
import {clsx} from 'clsx'
import {isValidElementType} from 'react-is'
import type {TextInputProps} from '../../TextInput/TextInput'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../../utils/polymorphic'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import UnstyledTextInput from '../../internal/components/UnstyledTextInput'
import VisuallyHidden from '../../_VisuallyHidden'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {useTextInputContext} from './TextInputContext'
import {TextInputRootImpl, TextInputInputGroup, TextInputCharacterCounter} from './TextInputParts'

export type {TextInputProps} from '../../TextInput/TextInput'

function ConfiguredChildren({
  icon: Icon,
  leadingVisual: LeadingVisual,
  trailingVisual: TrailingVisual,
  trailingAction,
  className,
  loading,
  loaderPosition = 'auto',
  loaderText = 'Loading',
  characterLimit,
  forwardedRef,
  disabled,
  required,
  type = 'text',
  value,
  defaultValue,
  onFocus,
  onBlur,
  onChange,
  'data-component': dataComponent,
  ...props
}: Omit<React.ComponentPropsWithoutRef<'input'>, 'size'> &
  Pick<
    TextInputProps,
    | 'icon'
    | 'leadingVisual'
    | 'trailingVisual'
    | 'trailingAction'
    | 'loading'
    | 'loaderPosition'
    | 'loaderText'
    | 'characterLimit'
    | 'data-component'
  > & {forwardedRef: React.ForwardedRef<HTMLInputElement>}) {
  const {inputRef, state, setFocused, setLength, leadingId, trailingId, loadingId, counterMessageId} =
    useTextInputContext()
  const ref = useMergedRefs<HTMLElement>(inputRef, forwardedRef)
  const showLeading =
    loading && (loaderPosition === 'leading' || Boolean(LeadingVisual && loaderPosition !== 'trailing'))
  const showTrailing =
    loading && (loaderPosition === 'trailing' || Boolean(loaderPosition === 'auto' && !LeadingVisual))
  const description =
    clsx(
      characterLimit && counterMessageId,
      props['aria-describedby'],
      LeadingVisual && leadingId,
      TrailingVisual && trailingId,
      loading && loadingId,
    ) || undefined
  return (
    <>
      <TextInputInputGroup className={className}>
        {Icon && <Icon className="TextInput-icon" data-component="TextInput.Icon" />}
        <TextInputInnerVisualSlot
          visualPosition="leading"
          showLoadingIndicator={showLeading}
          hasLoadingIndicator={typeof loading === 'boolean'}
          id={leadingId}
        >
          {typeof LeadingVisual !== 'string' && isValidElementType(LeadingVisual) ? <LeadingVisual /> : LeadingVisual}
        </TextInputInnerVisualSlot>
        <UnstyledTextInput
          ref={ref}
          disabled={disabled}
          onFocus={event => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={event => {
            setFocused(false)
            onBlur?.(event)
          }}
          onChange={event => {
            if (characterLimit && value === undefined) setLength(event.target.value.length)
            onChange?.(event)
          }}
          type={type}
          aria-required={required}
          aria-invalid={state.validationStatus === 'error' ? 'true' : undefined}
          value={value}
          defaultValue={defaultValue}
          {...props}
          aria-describedby={description}
          data-component={dataComponent ?? 'input'}
        />
        {loading && <VisuallyHidden id={loadingId}>{loaderText}</VisuallyHidden>}
        <TextInputInnerVisualSlot
          visualPosition="trailing"
          showLoadingIndicator={showTrailing}
          hasLoadingIndicator={typeof loading === 'boolean'}
          id={trailingId}
        >
          {typeof TrailingVisual !== 'string' && isValidElementType(TrailingVisual) ? (
            <TrailingVisual />
          ) : (
            TrailingVisual
          )}
        </TextInputInnerVisualSlot>
        {trailingAction}
      </TextInputInputGroup>
      {characterLimit ? <TextInputCharacterCounter /> : characterLimit === 0 ? 0 : null}
    </>
  )
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    size,
    validationStatus,
    disabled,
    block,
    monospace,
    contrast,
    loading,
    loaderPosition,
    loaderText,
    characterLimit,
    width,
    minWidth,
    maxWidth,
    variant,
    required,
    value,
    defaultValue,
    ...props
  },
  ref,
) {
  return (
    <TextInputRootImpl
      {...{
        size,
        validationStatus,
        disabled,
        block,
        monospace,
        contrast,
        loading,
        loaderPosition,
        loaderText,
        characterLimit,
        width,
        minWidth,
        maxWidth,
        variant,
      }}
      value={value}
      defaultValue={defaultValue}
      configured={{
        leading: Boolean(props.leadingVisual),
        trailing: Boolean(props.trailingVisual),
        action: Boolean(props.trailingAction),
      }}
    >
      <ConfiguredChildren
        {...props}
        {...{loading, loaderPosition, loaderText, characterLimit, disabled, required, value, defaultValue}}
        forwardedRef={ref}
      />
    </TextInputRootImpl>
  )
}) as PolymorphicForwardRefComponent<'input', TextInputProps>
