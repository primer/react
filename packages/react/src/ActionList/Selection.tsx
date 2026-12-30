import React from 'react'
import {CheckIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import type {ActionListGroupProps} from './Group'
import {GroupContext} from './GroupContext'
import {type ActionListProps, type ActionListItemProps, ListContext} from './shared'
import {VisualContainer} from './Visuals'
import inputClasses from '../Checkbox/shared.module.css'
import Radio from '../Radio'
import radioClasses from '../Radio/Radio.module.css'
import classes from './ActionList.module.css'
import {warning} from '../utils/warning'

type SelectionProps = Pick<ActionListItemProps, 'selected' | 'className'> & {decorativeRadio: boolean}
export const Selection: React.FC<React.PropsWithChildren<SelectionProps>> = ({
  selected,
  className,
  decorativeRadio,
}) => {
  const {selectionVariant: listSelectionVariant, role: listRole} = React.useContext(ListContext)
  const {selectionVariant: groupSelectionVariant} = React.useContext(GroupContext)

  /** selectionVariant in Group can override the selectionVariant in List root */
  /** fallback to selectionVariant from container menu if any (ActionMenu, SelectPanel ) */
  let selectionVariant: ActionListProps['selectionVariant'] | ActionListGroupProps['selectionVariant']
  if (typeof groupSelectionVariant !== 'undefined') selectionVariant = groupSelectionVariant
  else selectionVariant = listSelectionVariant

  if (!selectionVariant) {
    // if selectionVariant is not set on List, but Item is selected
    // warn in development
    if (selected) {
      warning(true, 'For Item to be selected, ActionList or ActionList.Group should have a selectionVariant defined.')
    }
    return null
  }

  if (selectionVariant === 'radio') {
    return (
      <VisualContainer className={className} data-component="ActionList.Selection">
        {decorativeRadio ? (
          <span
            aria-hidden="true"
            className={clsx(inputClasses.Input, radioClasses.Radio)}
            data-component="Radio"
            data-indicator-checked={selected}
          />
        ) : (
          <Radio value="unused" checked={selected} aria-hidden tabIndex={-1} />
        )}
      </VisualContainer>
    )
  }

  if (selectionVariant === 'single' || listRole === 'menu') {
    return (
      <VisualContainer className={className} data-component="ActionList.Selection">
        <CheckIcon className={classes.SingleSelectCheckmark} />
      </VisualContainer>
    )
  }

  return (
    <VisualContainer className={className} data-component="ActionList.Selection">
      <div className={classes.MultiSelectCheckbox} />
    </VisualContainer>
  )
}
