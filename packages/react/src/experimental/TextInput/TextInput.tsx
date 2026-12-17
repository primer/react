import React from 'react'
import LegacyTextInput, {type TextInputProps} from '../../TextInput/TextInput'

export type {TextInputProps} from '../../TextInput/TextInput'

/** The configured TextInput. A separate component, so the parts attached to it stay off the stable export. Use `TextInput.Input` to render a different element. */
export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  return <LegacyTextInput {...props} ref={ref} />
})
