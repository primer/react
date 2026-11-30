import {cloneElement, forwardRef, isValidElement, useMemo} from 'react'
import type {ComponentPropsWithoutRef, PropsWithChildren} from 'react'
import {useId} from '../hooks/useId'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {useRender} from '../hooks/useRender'
import type {RenderComponentProps} from '../hooks/useRender'
import {mergeProps} from '../utils/mergeProps'
import {Button} from './Button'
import {Popover as BasePopover, Root as PopoverRoot} from './Popover'
import classes from './Tooltip.module.css'
import {TooltipContext, useTooltipContext} from './TooltipContext'
import {useAnchorPosition} from './useAnchorPosition'
import type {AnchorPositionTargetOptions} from './useAnchorPosition'
import {useTooltip} from './useTooltip'

type RootProps = PropsWithChildren<{
  id?: string
  /** Hover delay when no other tooltip is active. Defaults to 50 ms. Keyboard focus opens immediately. */
  delayMs?: number
}>

function Root({children, id, delayMs = 50}: RootProps) {
  const tooltipId = useId(id)
  const anchorPosition = useAnchorPosition()
  const tooltip = useTooltip(delayMs)
  const value = useMemo(() => {
    return {id: tooltipId, ...anchorPosition, ...tooltip}
  }, [tooltipId, anchorPosition, tooltip])

  return <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>
}

type TriggerProps = RenderComponentProps<'button'>

const Trigger = forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  {render, 'aria-describedby': describedBy, ...rest},
  ref,
) {
  const {id, hasPopover, getAnchorProps, triggerEvents} = useTooltipContext()
  const element = isValidElement<Pick<TriggerProps, 'aria-describedby'>>(render) ? render : null
  const description = [describedBy, element?.props['aria-describedby'], hasPopover ? id : undefined]
    .filter(Boolean)
    .join(' ')

  return useRender({
    defaultTagName: Button,
    render: element ? cloneElement(element, {'aria-describedby': description || undefined}) : render,
    props: mergeProps(
      {type: 'button', ...getAnchorProps(), ...triggerEvents},
      {
        ...rest,
        'aria-describedby': description || undefined,
      },
    ),
    ref,
  })
})

type PopoverProps = Omit<ComponentPropsWithoutRef<'div'>, 'id' | 'popover' | 'role'> & AnchorPositionTargetOptions

const Popover = forwardRef<HTMLElement, PopoverProps>(function Popover(
  {alignment = 'center', placement = 'above', fallbackStrategy, gap, ...rest},
  ref,
) {
  const {id, setPopover, getTargetProps, tooltipEvents} = useTooltipContext()
  const mergedRef = useMergedRefs(ref, setPopover)
  const tooltipProps = mergeProps(
    mergeProps(getTargetProps({alignment, placement, fallbackStrategy, gap}), {
      className: classes.Tooltip,
      ...tooltipEvents,
    }),
    rest,
  )

  return (
    <PopoverRoot id={id} popover="manual">
      <BasePopover {...tooltipProps} ref={mergedRef} role="tooltip" />
    </PopoverRoot>
  )
})

export {Root, Trigger, Popover}
export type {RootProps, TriggerProps, PopoverProps}
