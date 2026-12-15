import React from 'react'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import type {getCharacterCountState} from '../../utils/character-counter'

/** State supplied to each TextInput render function. */
export type TextInputState = {
  size: 'small' | 'medium' | 'large'
  validationStatus?: 'error' | 'success'
  disabled: boolean
  focused: boolean
  loading: boolean
  isOverLimit: boolean
}

export type Registration = {
  kind: 'leading' | 'trailing' | 'action' | 'counter' | 'loading'
  id?: string
}

export const TextInputContext = React.createContext<
  | {
      state: TextInputState
      options: TextInputNonPassthroughProps
      inputProps: Pick<
        React.ComponentPropsWithoutRef<'input'>,
        'id' | 'required' | 'aria-describedby' | 'value' | 'defaultValue'
      >
      labelId?: string
      formControlId?: string
      inputRef: React.MutableRefObject<HTMLElement | null>
      setInputElement: (element: HTMLElement | null) => void
      setFocused: (focused: boolean) => void
      setLength: (length: number) => void
      register: (key: string, registration: Registration) => () => void
      registrations: Record<string, Registration>
      configured?: {leading: boolean; trailing: boolean; action: boolean}
      leadingId: string
      trailingId: string
      loadingId: string
      counterId: string
      counterMessageId: string
      counter?: ReturnType<typeof getCharacterCountState>
    }
  | undefined
>(undefined)

export function useTextInputContext() {
  const context = React.useContext(TextInputContext)
  if (!context) throw new Error('TextInput parts must be rendered inside TextInput.Root')
  return context
}
