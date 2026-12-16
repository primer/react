import {TextInput as TextInputImpl} from './TextInput'
import {TextInputRoot} from './TextInputRoot'
import {TextInputInputGroup} from './TextInputInputGroup'
import {TextInputInput} from './TextInputInput'
import {TextInputLeadingVisual, TextInputTrailingVisual} from './TextInputVisual'
import {TextInputTrailingAction} from './TextInputTrailingAction'
import {TextInputCharacterCounter} from './TextInputCharacterCounter'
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
export type {TextInputRootProps} from './TextInputRoot'
export type {TextInputInputGroupProps} from './TextInputInputGroup'
export type {TextInputInputProps} from './TextInputInput'
export type {TextInputVisualProps} from './TextInputVisual'
export type {TextInputTrailingActionProps} from './TextInputTrailingAction'
export type {TextInputCharacterCounterProps} from './TextInputCharacterCounter'
