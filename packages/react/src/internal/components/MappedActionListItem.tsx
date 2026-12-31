import {forwardRef, memo} from 'react'
import {useEffectCallback} from '../hooks/useEffectCallback'
import {ActionList} from '../../ActionList'
import {renderActionListItemContent} from './ActionListItemContent'
import type {ItemInput, RenderItemFn} from '../../FilteredActionList/types'

type MappedItemProps = ItemInput & {renderItem?: RenderItemFn}

const MappedItem = forwardRef<HTMLLIElement, MappedItemProps>((item, ref) => {
  const {
    id,
    description,
    descriptionVariant,
    text,
    trailingVisual,
    leadingVisual,
    trailingText,
    trailingIcon,
    onAction,
    children,
    ...rest
  } = item

  // SelectPanel can recreate onAction when its selection or callbacks change.
  // Keep the default option stable while forwarding events to the current item.
  const onSelect = useEffectCallback((event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    onAction?.(item, event as React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>)
  })

  // keep backward compatibility for renderItem
  // escape hatch for custom Item rendering
  if (typeof item.renderItem === 'function') return item.renderItem(item)

  return (
    // @ts-expect-error ItemInput also permits the native div onSelect handler in rest.
    <Option role="option" onSelect={onSelect} data-id={id} ref={ref} {...rest}>
      {renderActionListItemContent({
        text,
        description,
        descriptionVariant,
        leadingVisual,
        trailingVisual,
        trailingIcon,
        trailingText,
        children,
      })}
    </Option>
  )
})

const Option = memo(ActionList.Item)
export const MappedActionListItem = memo(MappedItem)
