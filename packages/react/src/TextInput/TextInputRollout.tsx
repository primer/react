import React from 'react'
import LegacyTextInput, {type TextInputProps} from './TextInput'
import {TextInput as ExperimentalTextInput} from '../experimental/TextInput'
import {useFeatureFlag} from '../FeatureFlags'

const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  const enabled = useFeatureFlag('primer_react_text_input_parts')
  const Component = enabled ? ExperimentalTextInput : LegacyTextInput
  return <Component {...props} ref={ref} />
}) as typeof LegacyTextInput

export default Object.assign(TextInput, {
  __SLOT__: LegacyTextInput.__SLOT__,
  Action: LegacyTextInput.Action,
})
