import React from 'react'
import type {SelectPanelState} from './useSelectPanel'

type SelectPanelShellState = Omit<SelectPanelState<never>, 'selected' | 'selectItem' | 'isSelected'> & {
  forms: ReadonlySet<HTMLFormElement>
  registerForm: (form: HTMLFormElement) => () => void
}

export const SelectPanelContext = React.createContext<SelectPanelShellState | null>(null)
export const ParentPanelContext = React.createContext<SelectPanelShellState | null>(null)
export const SelectPanelDialogContext = React.createContext(false)
export const SelectPanelSelectionContext = React.createContext<Pick<
  SelectPanelState,
  'selected' | 'selectItem' | 'isSelected'
> | null>(null)

export function useSelectPanelFormRegistration() {
  const [forms, setForms] = React.useState<ReadonlySet<HTMLFormElement>>(() => new Set())
  const registerForm = React.useCallback((form: HTMLFormElement) => {
    setForms(current => new Set(current).add(form))
    return () => {
      setForms(current => {
        const next = new Set(current)
        next.delete(form)
        return next
      })
    }
  }, [])
  return {forms, registerForm}
}

export function useSelectPanelContext() {
  const context = React.useContext(SelectPanelContext)
  if (context === null) {
    throw new Error('SelectPanel parts must be rendered inside SelectPanel.Root.')
  }
  return context
}

export function useSelectPanelSelection() {
  const context = React.useContext(SelectPanelSelectionContext)
  if (context === null) {
    throw new Error('SelectPanel items and rows must be rendered inside SelectPanel.Root.')
  }
  return context
}
