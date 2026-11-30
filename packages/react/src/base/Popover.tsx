import React from 'react'
import type {PropsWithChildren} from 'react'
import {useRender} from '../hooks/useRender'
import type {RenderComponentProps} from '../hooks/useRender'
import {mergeProps} from '../utils/mergeProps'
import {Button} from './Button'
import {PopoverContext, usePopoverContext} from './PopoverContext'
import {usePopover} from './usePopover'
import type {UsePopoverConfig} from './usePopover'

type RootProps = PropsWithChildren<UsePopoverConfig>

function Root({children, id, popover}: RootProps) {
  const value = usePopover({
    id,
    popover,
  })
  return <PopoverContext.Provider value={value}>{children}</PopoverContext.Provider>
}

type TriggerProps = RenderComponentProps<'button'>

const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(function Trigger({render, ...rest}, forwardedRef) {
  const {getTriggerProps} = usePopoverContext()

  return useRender({
    defaultTagName: Button,
    render,
    props: mergeProps({type: 'button', ...getTriggerProps()}, rest),
    ref: forwardedRef,
  })
})

type PopoverProps = RenderComponentProps<'div'>

const Popover = React.forwardRef<HTMLElement, PopoverProps>(function Popover({render, ...rest}, forwardedRef) {
  const {getPopoverProps} = usePopoverContext()

  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps(getPopoverProps(), rest),
    ref: forwardedRef,
  })
})

type CloseProps = RenderComponentProps<'button'>

const Close = React.forwardRef<HTMLButtonElement, CloseProps>(function Close({render, ...rest}, forwardedRef) {
  const {getCloseProps} = usePopoverContext()

  return useRender({
    defaultTagName: Button,
    render,
    props: mergeProps({type: 'button', ...getCloseProps()}, rest),
    ref: forwardedRef,
  })
})

export {Root, Trigger, Popover, Close}
export type {RootProps, TriggerProps, PopoverProps, CloseProps}
