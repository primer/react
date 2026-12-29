import type React from 'react'
import {isValidElementType} from 'react-is'
import {ActionList} from '../../ActionList'

export interface ActionListItemContentProps {
  text?: string
  description?: string
  descriptionVariant?: 'inline' | 'block'
  leadingVisual?: React.ElementType
  trailingVisual?: React.ElementType | React.ReactNode
  trailingIcon?: React.ElementType
  trailingText?: string
  children?: React.ReactNode
}

// Materialize slots so ActionList.Item can discover them among its direct children.
// Keep the array unchanged so consumer-provided children retain their keys.
export function renderActionListItemContent({
  text,
  description,
  descriptionVariant,
  leadingVisual: LeadingVisual,
  trailingVisual: TrailingVisual,
  trailingIcon: TrailingIcon,
  trailingText,
  children,
}: ActionListItemContentProps): React.ReactNode[] {
  return [
    LeadingVisual ? (
      // eslint-disable-next-line primer-react/direct-slot-children -- callers materialize this array directly inside ActionList.Item
      <ActionList.LeadingVisual key="leadingVisual">
        <LeadingVisual />
      </ActionList.LeadingVisual>
    ) : null,
    children,
    text,
    description ? (
      // eslint-disable-next-line primer-react/direct-slot-children -- callers materialize this array directly inside ActionList.Item
      <ActionList.Description key="description" variant={descriptionVariant}>
        {description}
      </ActionList.Description>
    ) : null,
    TrailingVisual ? (
      // eslint-disable-next-line primer-react/direct-slot-children -- callers materialize this array directly inside ActionList.Item
      <ActionList.TrailingVisual key="trailingVisual">
        {typeof TrailingVisual !== 'string' && isValidElementType(TrailingVisual) ? <TrailingVisual /> : TrailingVisual}
      </ActionList.TrailingVisual>
    ) : TrailingIcon || trailingText ? (
      // eslint-disable-next-line primer-react/direct-slot-children -- callers materialize this array directly inside ActionList.Item
      <ActionList.TrailingVisual key="trailingVisual">
        {trailingText}
        {TrailingIcon && <TrailingIcon />}
      </ActionList.TrailingVisual>
    ) : null,
  ]
}
