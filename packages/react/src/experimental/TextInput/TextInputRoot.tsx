import React from 'react'
import LegacyTextInput, {type TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import {useFormControlContext} from '../../FormControl/_FormControlContext'
import {useSlots} from '../../hooks/useSlots'
import {joinIds} from '../../internal/utils/joinIds'
import {getRenderedChildren} from '../../internal/utils/renderPart'
import {getCharacterCountState} from '../../utils/character-counter'
import {TextInputContext, TextInputCounterContext, type TextInputState} from './TextInputContext'
import {TextInputCharacterCounter} from './TextInputCharacterCounter'
import {TextInputInput} from './TextInputInput'
import {TextInputInputGroup} from './TextInputInputGroup'
import {getInitialValue} from './textInputUtils'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'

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

/** Owns the length, so typing re-renders only the parts that read the count. Without a limit it provides nothing. */
function TextInputCounterProvider({
  limit,
  initialLength,
  hasCounter,
  onOverLimitChange,
  children,
}: {
  limit: number | undefined
  initialLength: number
  hasCounter: boolean
  onOverLimitChange: (isOverLimit: boolean) => void
  children: React.ReactNode
}) {
  const [length, setLength] = React.useState(initialLength)
  const messageId = React.useId()
  const count = limit ? getCharacterCountState(length, limit) : undefined
  const isOverLimit = count?.isOverLimit ?? false
  // Root re-renders only when the input crosses the limit.
  useIsomorphicLayoutEffect(() => onOverLimitChange(isOverLimit), [isOverLimit, onOverLimitChange])
  return (
    <TextInputCounterContext.Provider
      value={count && {count, messageId: hasCounter ? messageId : undefined, setLength}}
    >
      {children}
    </TextInputCounterContext.Provider>
  )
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
    'use memo'
    const formControl = useFormControlContext()
    const [{counter, group}] = useSlots(children, {
      counter: TextInputCharacterCounter,
      group: TextInputInputGroup,
    })
    // The counter renders before the input mounts, so the server counts the authored value.
    const [{input}] = useSlots(group && getRenderedChildren(group.props.children, group.props.render), {
      input: TextInputInput,
    })
    const limit = options.characterLimit
    const initialLength = String(getInitialValue({value, defaultValue}, input?.props) ?? '').length
    const [overLimit, setOverLimit] = React.useState(() =>
      limit ? getCharacterCountState(initialLength, limit).isOverLimit : false,
    )
    // Kept in sync by the counter provider. The initial value lets the server render the error state.
    const isOverLimit = Boolean(limit) && overLimit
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
        }}
      >
        <TextInputCounterProvider
          limit={limit}
          initialLength={initialLength}
          hasCounter={Boolean(counter)}
          onOverLimitChange={setOverLimit}
        >
          {children}
        </TextInputCounterProvider>
      </TextInputContext.Provider>
    )
  },
  {displayName: 'TextInput.Root', __SLOT__: LegacyTextInput.__SLOT__},
)
