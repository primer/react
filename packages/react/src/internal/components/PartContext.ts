import React from 'react'

export type PartElementProps = React.HTMLAttributes<HTMLElement> & React.RefAttributes<HTMLElement>
export type PartScope = 'input' | 'item' | 'group' | 'heading' | 'overlay' | 'message'

export interface PartContextValue {
  as: React.ElementType
  render?: React.ReactElement | ((props: PartElementProps) => React.ReactElement)
  elementRef?: React.Ref<HTMLElement>
  scope?: PartScope
}

export const PartContext = React.createContext<PartContextValue | null>(null)

export function usePartScope(scope: PartScope) {
  return React.useContext(PartContext)?.scope === scope
}
