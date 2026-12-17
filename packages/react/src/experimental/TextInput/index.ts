import {TextInput as TextInputImpl} from './TextInput'
import {TextInputRoot} from './TextInputRoot'
import {TextInputInputGroup} from './TextInputInputGroup'
import {TextInputInput} from './TextInputInput'
import {TextInputLeadingVisual, TextInputTrailingVisual} from './TextInputVisual'
import {TextInputTrailingAction} from './TextInputTrailingAction'
import {TextInputCharacterCounter} from './TextInputCharacterCounter'
import LegacyTextInput from '../../TextInput/TextInput'

function addSlot<T extends object>(component: T, name: string) {
  return Object.assign(component, {displayName: name, __SLOT__: Symbol(name)})
}

const InputGroup = addSlot(TextInputInputGroup, 'TextInput.InputGroup')
const Input = addSlot(TextInputInput, 'TextInput.Input')
const LeadingVisual = addSlot(TextInputLeadingVisual, 'TextInput.LeadingVisual')
const TrailingVisual = addSlot(TextInputTrailingVisual, 'TextInput.TrailingVisual')
const TrailingAction = addSlot(TextInputTrailingAction, 'TextInput.TrailingAction')
const CharacterCounter = addSlot(TextInputCharacterCounter, 'TextInput.CharacterCounter')

export const TextInput = Object.assign(TextInputImpl, {
  __SLOT__: LegacyTextInput.__SLOT__,
  Root: TextInputRoot,
  InputGroup,
  Input,
  LeadingVisual,
  TrailingVisual,
  TrailingAction,
  Action: TrailingAction,
  CharacterCounter,
})

export type {TextInputProps} from './TextInput'
export type {TextInputActionProps} from '../../TextInput'
export type {TextInputState} from './TextInputContext'
export type {TextInputRootProps} from './TextInputRoot'
export type {TextInputInputGroupProps} from './TextInputInputGroup'
export type {TextInputInputProps} from './TextInputInput'
export type {TextInputVisualProps} from './TextInputVisual'
export type {TextInputTrailingActionProps} from './TextInputTrailingAction'
export type {TextInputCharacterCounterProps} from './TextInputCharacterCounter'
