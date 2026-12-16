import React from 'react'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import type {StyledWrapperProps} from '../../internal/components/TextInputWrapper'
import {forwardRenderPart, type RenderPartFunction} from '../../internal/utils/renderPart'
import type {CharacterCountState} from '../../utils/character-counter'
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

/** `forwardRenderPart` with TextInput's render props and state. */
export function forwardTextInputPart<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = TextInputRenderProps,
>(render: RenderPartFunction<DefaultElement, OwnProps, RenderProps, TextInputState>) {
  return forwardRenderPart<DefaultElement, OwnProps, RenderProps, TextInputState>(render)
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
    }
  | undefined
>(undefined)

export function useTextInputContext() {
  const context = React.useContext(TextInputContext)
  if (!context) throw new Error('TextInput parts must be rendered inside TextInput.Root')
  return context
}

export const TextInputGroupContext = React.createContext<
  | {
      loadingSide: LoadingSide | undefined
      describedBy: string | undefined
      loader: React.ReactNode
      leadingId: string
      trailingId: string
    }
  | undefined
>(undefined)

/** Only provided when Root has a `characterLimit`, so typing re-renders just the parts that show the count. */
export const TextInputCounterContext = React.createContext<
  | {
      count: CharacterCountState
      /** Set when a CharacterCounter part is rendered, so Input references its message. */
      messageId: string | undefined
      setLength: (length: number) => void
    }
  | undefined
>(undefined)
