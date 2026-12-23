import type React from 'react'
import type {SelectPanelValue} from './useSelectPanel'

export interface SelectPanelVirtualItem {
  value: SelectPanelValue
  disabled?: boolean
}

export interface SelectPanelVirtualization {
  /** The complete filtered collection in display order, with unique, stable values. */
  items: readonly SelectPanelVirtualItem[]
  /** Scroll the value into view. Primer waits for its Item to mount before moving focus. */
  onRequestVisible: (request: {value: SelectPanelValue}) => void
  /** Resolve a viewport-sized jump using the consumer's measured or estimated row geometry. */
  getPageValue: (request: {value: SelectPanelValue; direction: 'previous' | 'next'}) => SelectPanelValue
}

export interface SelectPanelVirtualState {
  /** Keep this option mounted, even when it is outside the visible range. */
  activeValue: SelectPanelValue | undefined
  /** Mount this option as well; focus remains on the active option until it is ready. */
  pendingValue: SelectPanelValue | undefined
}

export interface SelectPanelListProps extends Omit<React.ComponentPropsWithoutRef<'ul'>, 'children'> {
  virtualization?: SelectPanelVirtualization
  children?: React.ReactNode | ((state: SelectPanelVirtualState) => React.ReactNode)
}
