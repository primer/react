import type {ItemInput} from '../FilteredActionList'

export interface SelectPanelSingleSelection {
  /**
   * The selected item, or an array of selected items for multi-select. Passing an array makes the panel multi-select.
   */
  selected: ItemInput | undefined
  /**
   * Called with the new selection when the selected item(s) change.
   */
  onSelectedChange: (selected: ItemInput | undefined) => void
}

export interface SelectPanelMultiSelection {
  /**
   * The selected item, or an array of selected items for multi-select. Passing an array makes the panel multi-select.
   */
  selected: ItemInput[]
  /**
   * Called with the new selection when the selected item(s) change.
   */
  onSelectedChange: (selected: ItemInput[]) => void
}

export type InitialLoadingType = 'spinner' | 'skeleton'
