import React from 'react'
import {isValidElementType} from 'react-is'
import type {TextInputProps} from '../../TextInput/TextInput'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../../utils/polymorphic'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import VisuallyHidden from '../../_VisuallyHidden'
import {TextInputContext} from './TextInputContext'
import {TextInputRootImpl, TextInputInputGroup, TextInputInput, TextInputCharacterCounter} from './TextInputParts'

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
  > & {forwardedRef: React.ForwardedRef<HTMLInputElement>}) {
  const context = React.useContext(TextInputContext)!
  const showLeading =
    loading && (loaderPosition === 'leading' || Boolean(LeadingVisual && loaderPosition !== 'trailing'))
  const showTrailing =
    loading && (loaderPosition === 'trailing' || Boolean(loaderPosition === 'auto' && !LeadingVisual))
  return (
    <>
      <TextInputInputGroup className={className}>
        {Icon && <Icon className="TextInput-icon" data-component="TextInput.Icon" />}
        <TextInputInnerVisualSlot
          visualPosition="leading"
          showLoadingIndicator={showLeading}
          hasLoadingIndicator={typeof loading === 'boolean'}
          id={context.leadingId}
        >
          {typeof LeadingVisual !== 'string' && isValidElementType(LeadingVisual) ? <LeadingVisual /> : LeadingVisual}
        </TextInputInnerVisualSlot>
        <TextInputInput {...props} ref={forwardedRef} />
        {loading && <VisuallyHidden id={context.loadingId}>{loaderText}</VisuallyHidden>}
        <TextInputInnerVisualSlot
          visualPosition="trailing"
          showLoadingIndicator={showTrailing}
          hasLoadingIndicator={typeof loading === 'boolean'}
          id={context.trailingId}
        >
          {typeof TrailingVisual !== 'string' && isValidElementType(TrailingVisual) ? (
            <TrailingVisual />
          ) : (
            TrailingVisual
          )}
        </TextInputInnerVisualSlot>
        {trailingAction}
      </TextInputInputGroup>
      {characterLimit ? <TextInputCharacterCounter /> : null}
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
    'aria-describedby': describedBy,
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
        required,
        id: props.id,
      }}
      aria-describedby={describedBy}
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
        {...{loading, loaderPosition, loaderText, characterLimit, value, defaultValue}}
        forwardedRef={ref}
      />
    </TextInputRootImpl>
  )
}) as PolymorphicForwardRefComponent<'input', TextInputProps>
