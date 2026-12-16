import type React from 'react'
import {clsx} from 'clsx'
import TextInput from '../TextInput'
import type {TextInputProps} from '../TextInput'
import classes from './FilteredActionList.module.css'
import {mergeIdRefs} from '../internal/utils/idRefs'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'

export interface FilteredActionListInputProps extends Partial<Omit<TextInputProps, 'onChange' | 'onKeyDown'>> {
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
  const consistentIdReferences = useConsistentIdReferences()
  const ariaDescribedBy = consistentIdReferences
    ? mergeIdRefs(restTextInputProps['aria-describedby'], inputDescriptionTextId)
    : // primer_react_consistent_id_references off: a consumer aria-describedby replaces the input's own
      'aria-describedby' in restTextInputProps
      ? restTextInputProps['aria-describedby']
      : inputDescriptionTextId
  return (
    <div className={classes.Header} data-component="FilteredActionList.Header">
      <TextInput
        // @ts-expect-error it needs a non nullable ref
        ref={inputRef}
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
        loaderPosition={'leading'}
        loading={loading}
        className={clsx(className, {[classes.FullScreenTextInput]: fullScreenOnNarrow})}
        {...restTextInputProps}
        aria-describedby={ariaDescribedBy}
      />
    </div>
  )
}
