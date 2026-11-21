import './invokers-polyfill'
import {useId} from '../hooks/useId'
import {useAnchorPosition} from './useAnchorPosition'
import type {UseAnchorPositionReturn} from './useAnchorPosition'

type UsePopoverConfig = {
  id?: string
  popover?: PopoverValue
}

type UsePopoverReturn = {
  getTriggerProps: () => TriggerProps
  getPopoverProps: () => PopoverProps
  getCloseProps: () => CloseProps
}

type TriggerProps = ReturnType<UseAnchorPositionReturn['getAnchorProps']> & {
  commandfor: string
  command: 'toggle-popover'
}

type PopoverValue = 'auto' | 'hint' | 'manual'

type PopoverProps = ReturnType<UseAnchorPositionReturn['getTargetProps']> & {
  id: string
  popover: PopoverValue
}

type CloseProps = {
  commandfor: string
  command: 'hide-popover'
}

function usePopover({id, popover = 'auto'}: UsePopoverConfig = {}): UsePopoverReturn {
  const popoverId = useId(id)
  const {getAnchorProps, getTargetProps} = useAnchorPosition()

  function getTriggerProps(): TriggerProps {
    return {
      ...getAnchorProps(),
      commandfor: popoverId,
      command: 'toggle-popover',
    }
  }

  function getPopoverProps(): PopoverProps {
    return {
      ...getTargetProps(),
      id: popoverId,
      popover,
    }
  }

  function getCloseProps(): CloseProps {
    return {
      commandfor: popoverId,
      command: 'hide-popover',
    }
  }

  return {
    getTriggerProps,
    getPopoverProps,
    getCloseProps,
  }
}

export {usePopover}
export type {UsePopoverConfig, UsePopoverReturn}
