import React from 'react'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import type {StyledWrapperProps} from '../../internal/components/TextInputWrapper'
import type {getCharacterCountState} from '../../utils/character-counter'
import type {LoadingSide} from './textInputUtils'

/** State supplied to each TextInput render function. */
export type TextInputState = {
  size: 'small' | 'medium' | 'large'
  validationStatus?: 'error' | 'success'
  disabled: boolean
  focused: boolean
  loading: boolean
  isOverLimit: boolean
}

export type TextInputRenderProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.RefCallback<HTMLElement>
}

export const TextInputContext = React.createContext<
  | {
      state: TextInputState
      options: TextInputNonPassthroughProps
      wrapperProps: StyledWrapperProps & {'aria-busy': boolean}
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
      hasCounter: boolean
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

export const TextInputGroupContext = React.createContext<
  {loadingSide: LoadingSide | undefined; describedBy: string | undefined; loader: React.ReactNode} | undefined
>(undefined)
