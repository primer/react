import React from 'react'
import LegacyTextInput, {type TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import {useFormControlContext} from '../../FormControl/_FormControlContext'
import {useSlots} from '../../hooks/useSlots'
import {joinIds} from '../../internal/utils/joinIds'
import {getRenderedChildren} from '../../internal/utils/renderPart'
import {getCharacterCountState} from '../../utils/character-counter'
import {TextInputContext, type TextInputState} from './TextInputContext'
import {TextInputCharacterCounter} from './TextInputCharacterCounter'
import {TextInputInput} from './TextInputInput'
import {TextInputInputGroup} from './TextInputInputGroup'
import {getInitialValue} from './textInputUtils'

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
  Pick<React.ComponentPropsWithoutRef<'input'>, 'id' | 'required' | 'aria-describedby' | 'value' | 'defaultValue'> & {
    /** Authored parts. Put `CharacterCounter` directly in `Root`, or wrap it with `asSlot`. */
    children?: React.ReactNode
  }

export const TextInputRoot = Object.assign(
  function TextInputRoot({
    children,
    id,
    required,
    'aria-describedby': describedBy,
    value,
    defaultValue,
    ...options
  }: TextInputRootProps) {
    const formControl = useFormControlContext()
    const [{counter: counterPart, group}] = useSlots(children, {
      counter: TextInputCharacterCounter,
      group: TextInputInputGroup,
    })
    // The counter renders before the input mounts, so the server counts the authored value.
    const [{input}] = useSlots(group && getRenderedChildren(group.props.children, group.props.render), {
      input: TextInputInput,
    })
    const initialValue = getInitialValue({value, defaultValue}, input?.props)
    const [length, setLength] = React.useState(() => String(initialValue ?? '').length)
    const [focused, setFocused] = React.useState(false)
    const inputRef = React.useRef<HTMLElement | null>(null)
    const setInputElement = React.useCallback((element: HTMLElement | null) => {
      inputRef.current = element
      // A focused input that is replaced or removed doesn't fire blur.
      setFocused(element?.matches(':focus-within') ?? false)
    }, [])
    const leadingId = React.useId()
    const trailingId = React.useId()
    const loadingId = React.useId()
    const counterId = React.useId()
    const counterMessageId = React.useId()
    const counter = options.characterLimit ? getCharacterCountState(length, options.characterLimit) : undefined
    const state: TextInputState = {
      size: options.size ?? 'medium',
      validationStatus: counter?.isOverLimit ? 'error' : options.validationStatus,
      disabled: options.disabled ?? false,
      focused,
      loading: options.loading ?? false,
      isOverLimit: counter?.isOverLimit ?? false,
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
            // FormControl's own descriptions stay when the consumer adds one.
            'aria-describedby': joinIds(formControl.validationMessageId, formControl.captionId, describedBy),
            value,
            defaultValue,
          },
          inputRef,
          setInputElement,
          labelId: formControl.labelId,
          formControlId: formControl.isReferenced ? formControl.id : undefined,
          setFocused,
          setLength,
          hasCounter: Boolean(counterPart),
          leadingId,
          trailingId,
          loadingId,
          counterId,
          counterMessageId,
          counter,
        }}
      >
        {children}
      </TextInputContext.Provider>
    )
  },
  {displayName: 'TextInput.Root', __SLOT__: LegacyTextInput.__SLOT__},
)
