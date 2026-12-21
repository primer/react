import React from 'react'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import {formControlInputSlot, useFormControlContext} from '../../FormControl/_FormControlContext'
import {useSlots} from '../../hooks/useSlots'
import {useDevOnlyEffect} from '../../internal/hooks/useDevOnlyEffect'
import {joinIds} from '../../internal/utils/joinIds'
import {getCharacterCountState} from '../../utils/character-counter'
import {warning} from '../../utils/warning'
import {TextInputContext, TextInputCounterContext, type TextInputState} from './TextInputContext'
import {TextInputCharacterCounter} from './TextInputCharacterCounter'

/** Root supplies state and relationships without rendering an element. */
export type TextInputRootProps = Pick<
  TextInputNonPassthroughProps,
  | 'size'
  | 'validationStatus'
  | 'disabled'
  | 'block'
  | 'monospace'
  | 'contrast'
  | 'loading'
  | 'loaderPosition'
  | 'loaderText'
  | 'characterLimit'
  | 'width'
  | 'minWidth'
  | 'maxWidth'
> &
  Pick<React.ComponentPropsWithoutRef<'input'>, 'id' | 'required' | 'aria-describedby'> & {
    /** Count for the counter and validation. Required for a controlled `value` or custom editor. Defaults to an uncontrolled native input's length after mount. */
    characterCount?: number
    /** Authored parts. Put `CharacterCounter` directly in `Root`, or wrap it with `asSlot`. */
    children?: React.ReactNode
  }

export const TextInputRoot = Object.assign(
  function TextInputRoot({characterCount, ...props}: TextInputRootProps) {
    'use memo'
    const formControl = useFormControlContext()
    // Only a direct check, so Input can reference the counter's description on the server.
    const [{counter}] = useSlots(props.children, {counter: TextInputCharacterCounter})
    const disabled = getFieldFlag(formControl.disabled, props.disabled)
    const required = getFieldFlag(formControl.required, props.required)
    useDevOnlyEffect(() => {
      warning(
        props.disabled !== undefined && formControl.disabled !== undefined && props.disabled !== formControl.disabled,
        'FormControl overrides disabled on TextInput.Root.',
      )
      warning(
        props.required !== undefined && formControl.required !== undefined && props.required !== formControl.required,
        'FormControl overrides required on TextInput.Root.',
      )
    }, [formControl.disabled, formControl.required, props.disabled, props.required])
    // Uncontrolled native inputs report their length after mount. Controlled inputs and custom editors pass `characterCount`.
    const [length, setLength] = React.useState(0)
    const messageId = React.useId()
    const count = props.characterLimit
      ? getCharacterCountState(characterCount ?? length, props.characterLimit)
      : undefined
    return (
      <TextInputCounterContext.Provider
        value={
          count && {
            count,
            messageId: counter ? messageId : undefined,
            setLength: characterCount === undefined ? setLength : undefined,
          }
        }
      >
        <TextInputField
          {...props}
          validationStatus={props.validationStatus ?? formControl.validationStatus}
          disabled={disabled}
          required={required}
          isOverLimit={count?.isOverLimit ?? false}
        />
      </TextInputCounterContext.Provider>
    )
  },
  {displayName: 'TextInput.Root', ...formControlInputSlot},
)

/** FormControl's explicit value wins over Root's, including `false`. */
function getFieldFlag(fromFormControl?: boolean, fromRoot?: boolean) {
  return fromFormControl ?? fromRoot
}

// A length change only affects the rest of the field when it crosses the limit.
const TextInputField = React.memo(function TextInputField({
  children,
  id,
  required,
  'aria-describedby': describedBy,
  isOverLimit,
  ...options
}: TextInputRootProps & {isOverLimit: boolean}) {
  const formControl = useFormControlContext()
  const [focused, setFocused] = React.useState(false)
  const inputRef = React.useRef<HTMLElement | null>(null)
  const setInputElement = React.useCallback((element: HTMLElement | null) => {
    inputRef.current = element
    // A focused input that is replaced or removed doesn't fire blur.
    setFocused(element?.matches(':focus-within') ?? false)
  }, [])
  const state: TextInputState = {
    size: options.size ?? 'medium',
    validationStatus: isOverLimit ? 'error' : options.validationStatus,
    disabled: options.disabled ?? false,
    focused,
    loading: options.loading ?? false,
    isOverLimit,
  }
  return (
    <TextInputContext.Provider
      value={{
        state,
        options,
        wrapperProps: {
          block: options.block,
          contrast: options.contrast,
          disabled: options.disabled,
          monospace: options.monospace,
          size: options.size,
          width: options.width,
          minWidth: options.minWidth,
          maxWidth: options.maxWidth,
          validationStatus: state.validationStatus,
          isInputFocused: focused,
          'aria-busy': state.loading,
        },
        inputProps: {
          id,
          required,
          disabled: options.disabled,
          // FormControl's own descriptions stay when the consumer adds one.
          'aria-describedby': joinIds(formControl.validationMessageId, formControl.captionId, describedBy),
        },
        inputRef,
        setInputElement,
        labelId: formControl.labelId,
        formControlId: formControl.isReferenced ? formControl.id : undefined,
        setFocused,
      }}
    >
      {children}
    </TextInputContext.Provider>
  )
})
