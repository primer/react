import {TextInput as TextInputImpl} from './TextInput'
import {
  TextInputRoot,
  TextInputInputGroup,
  TextInputInput,
  TextInputLeadingVisual,
  TextInputTrailingVisual,
  TextInputTrailingAction,
  TextInputCharacterCounter,
} from './TextInputParts'
import LegacyTextInput from '../../TextInput/TextInput'

export const TextInput = Object.assign(TextInputImpl, {
  __SLOT__: LegacyTextInput.__SLOT__,
  Root: TextInputRoot,
  InputGroup: Object.assign(TextInputInputGroup, {
    displayName: 'TextInput.InputGroup',
    __SLOT__: Symbol('TextInput.InputGroup'),
  }),
  Input: Object.assign(TextInputInput, {displayName: 'TextInput.Input', __SLOT__: Symbol('TextInput.Input')}),
  LeadingVisual: Object.assign(TextInputLeadingVisual, {
    displayName: 'TextInput.LeadingVisual',
    __SLOT__: Symbol('TextInput.LeadingVisual'),
  }),
  TrailingVisual: Object.assign(TextInputTrailingVisual, {
    displayName: 'TextInput.TrailingVisual',
    __SLOT__: Symbol('TextInput.TrailingVisual'),
  }),
  TrailingAction: Object.assign(TextInputTrailingAction, {
    displayName: 'TextInput.TrailingAction',
    __SLOT__: Symbol('TextInput.TrailingAction'),
  }),
  Action: TextInputTrailingAction,
  CharacterCounter: Object.assign(TextInputCharacterCounter, {
    displayName: 'TextInput.CharacterCounter',
    __SLOT__: Symbol('TextInput.CharacterCounter'),
  }),
})

export type {TextInputProps} from './TextInput'
export type {TextInputActionProps} from '../../TextInput'
export type {TextInputState} from './TextInputContext'
export type {
  TextInputRootProps,
  TextInputInputGroupProps,
  TextInputInputProps,
  TextInputVisualProps,
  TextInputTrailingActionProps,
  TextInputCharacterCounterProps,
} from './TextInputParts'
