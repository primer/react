import {createRef} from 'react'
import {Button} from '../../Button'
import {Tooltip, type TooltipOpenChange} from '../Tooltip'

export function acceptsPolymorphicParts() {
  return (
    <Tooltip.Root
      onOpenChange={(change: TooltipOpenChange) => {
        if (change.reason === 'escape') change.cancel()
        if (change.reason === 'light-dismiss' || change.reason === 'disabled') {
          // @ts-expect-error non-cancelable transitions do not provide cancel()
          change.cancel()
        }
      }}
    >
      <Tooltip.Trigger as={Button} variant="primary" ref={createRef<HTMLButtonElement>()}>
        Save
      </Tooltip.Trigger>
      <Tooltip.Popup as="div">Save changes</Tooltip.Popup>
    </Tooltip.Root>
  )
}

export function rejectsConflictingSubstitutionProps() {
  return (
    <Tooltip.Root>
      {/* @ts-expect-error Tooltip.Trigger cannot combine `as` and `render` */}
      <Tooltip.Trigger as="a" render={<button type="button">X</button>} />
      {/* @ts-expect-error Tooltip.Popup cannot combine `as` and `render` */}
      <Tooltip.Popup as="div" render={<span>X</span>} />
    </Tooltip.Root>
  )
}
