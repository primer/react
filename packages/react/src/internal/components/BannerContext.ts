import React from 'react'
import type {BannerVariant} from '../../Banner/Banner'

export interface BannerState {
  /**
   * Banner variant shared with its parts.
   * @default 'info'
   */
  variant: BannerVariant
  /**
   * Banner padding.
   * @default 'default'
   */
  layout: 'default' | 'compact'
  /**
   * Responsive layout for the content and actions.
   * @default 'default'
   */
  actionsLayout: 'default' | 'inline' | 'stacked'
  /**
   * Remove side borders and rounded corners in confined spaces.
   * @default false
   */
  flush: boolean
  /**
   * Visually hide Title while retaining the region's accessible name.
   * @default false
   */
  hideTitle: boolean
  /**
   * Reserve the responsive action layout when the composition includes actions.
   * @default false
   */
  hasActions: boolean
}

interface BannerContextValue {
  titleId: string
  state: BannerState
  onDismiss?: () => void
}

export const BannerContext = React.createContext<BannerContextValue | undefined>(undefined)

export function useBannerContext() {
  const context = React.useContext(BannerContext)
  if (!context) {
    throw new Error('Banner parts must be rendered inside Banner or Banner.Root.')
  }
  return context
}
