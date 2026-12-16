import React from 'react'
import LegacyTextInput, {type TextInputProps} from '../../TextInput/TextInput'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../../utils/polymorphic'

export type {TextInputProps} from '../../TextInput/TextInput'

/** The configured TextInput. A separate component, so the parts attached to it stay off the stable export. */
export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  return <LegacyTextInput {...props} ref={ref} />
}) as PolymorphicForwardRefComponent<'input', TextInputProps>
