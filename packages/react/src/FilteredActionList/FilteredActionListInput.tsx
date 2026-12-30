import React from 'react'
import {clsx} from 'clsx'
import TextInput from '../TextInput'
import type {TextInputProps} from '../TextInput'
import classes from './FilteredActionList.module.css'
import {useMergedRefs} from '../hooks/useMergedRefs'

const DefaultInput = React.forwardRef<HTMLInputElement, TextInputProps>(function DefaultInput(props, ref) {
  return <TextInput {...props} ref={ref} />
})

export interface FilteredActionListInputProps extends Partial<Omit<TextInputProps, 'onChange' | 'onKeyDown'>> {
  /** @internal */
  InputComponent?: React.ComponentType<TextInputProps & React.RefAttributes<HTMLInputElement>>
  /** A ref assigned to the input. */
  inputRef: React.Ref<HTMLInputElement | null>
  /** Called when the input value changes. */
  onInputChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** Called when the input receives focus. */
  onInputFocus?: React.FocusEventHandler<HTMLInputElement>
  /** Called on `keypress` in the input. */
  onInputKeyPress?: React.KeyboardEventHandler<HTMLInputElement>
  /** Called on `keydown` in the input. */
  onInputKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
  /** Placeholder text for the input. Also used as its `aria-label`. */
  placeholderText?: string
  /** ID of the rendered list. Omit it while the list is not rendered. */
  listId?: string
  /** ID of the element that describes the input, set as its `aria-describedby`. */
  inputDescriptionTextId: string
  loading: boolean
  /** Set when the list is shown full screen on narrow viewports. Sizes the input text so iOS doesn't zoom in on focus. */
  fullScreenOnNarrow?: boolean
}

export function FilteredActionListInput({
  InputComponent = DefaultInput,
  inputRef,
  value,
  onInputChange,
  onInputFocus,
  onInputKeyPress,
  onInputKeyDown,
  placeholderText,
  listId,
  inputDescriptionTextId,
  loading,
  fullScreenOnNarrow,
  className,
  onFocus,
  ...restTextInputProps
}: FilteredActionListInputProps): React.JSX.Element {
  const ref = useMergedRefs<HTMLInputElement>(inputRef, undefined)
  return (
    <div className={classes.Header} data-component="FilteredActionList.Header">
      <InputComponent
        ref={ref}
        block
        width="auto"
        color="fg.default"
        value={value}
        onChange={onInputChange}
        onFocus={event => {
          onInputFocus?.(event)
          onFocus?.(event)
        }}
        onKeyPress={onInputKeyPress}
        onKeyDown={onInputKeyDown}
        placeholder={placeholderText}
        role="combobox"
        aria-expanded={listId !== undefined}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-label={placeholderText}
        aria-describedby={inputDescriptionTextId}
        loaderPosition={'leading'}
        loading={loading}
        className={clsx(className, {[classes.FullScreenTextInput]: fullScreenOnNarrow})}
        {...restTextInputProps}
      />
    </div>
  )
}
