import './invokers-polyfill'
import {forwardRef, useId, useMemo} from 'react'
import type {ComponentPropsWithoutRef, PropsWithChildren} from 'react'
import {DialogContext, useDialog} from './DialogContext'
import {Button} from './Button'
import {ScrollableRegion} from '../ScrollableRegion'
import {VisuallyHidden} from '../VisuallyHidden'
import {useRender} from '../hooks/useRender'
import type {RenderComponentProps} from '../hooks/useRender'

type RootProps = PropsWithChildren<{
  nonmodal?: boolean
}>

function Root({children, nonmodal = false}: RootProps) {
  const id = useId()
  const titleId = useId()
  const value = useMemo(() => {
    return {
      id,
      titleId,
      command: nonmodal ? 'show' : 'show-modal',
    } as const
  }, [id, nonmodal, titleId])
  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>
}

type TriggerProps = RenderComponentProps<'button'> & {
  commandfor?: string
  command?: string
}

const Trigger = forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  {commandfor, command, render, type = 'button', ...rest},
  ref,
) {
  const {id, command: parentCommand} = useDialog()
  const props = {
    ...rest,
    type,
    commandfor: commandfor ?? id,
    command: command ?? parentCommand,
  }

  return useRender({
    defaultTagName: Button,
    render,
    props,
    ref,
  })
})

type DialogProps = ComponentPropsWithoutRef<'dialog'>

const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  {'aria-labelledby': labelledby, children, ...rest},
  ref,
) {
  const {id, titleId} = useDialog()
  return (
    <dialog {...rest} ref={ref} id={id} aria-labelledby={labelledby ?? titleId}>
      {children}
    </dialog>
  )
})

type CloseProps = ComponentPropsWithoutRef<'button'> & {
  commandfor?: string
  command?: string
}

function Close({children, commandfor, command, type = 'button', ...rest}: CloseProps) {
  const {id} = useDialog()
  return (
    // @ts-expect-error -- `commandfor` and `command` are not standard HTML attributes, but are used by invokers-polyfill
    // eslint-disable-next-line react/button-has-type, react/no-unknown-property
    <button {...rest} type={type} commandfor={commandfor ?? id} command={command ?? 'close'}>
      {children}
    </button>
  )
}

type HeadingProps = React.HTMLAttributes<HTMLHeadingElement>

function Heading({children, id, autoFocus, tabIndex, ...rest}: HeadingProps) {
  const {titleId} = useDialog()

  return (
    <h2 {...rest} id={id ?? titleId} autoFocus={autoFocus} tabIndex={autoFocus ? (tabIndex ?? -1) : tabIndex}>
      {children}
    </h2>
  )
}

type ContentProps = Omit<React.ComponentPropsWithoutRef<'div'>, 'aria-label' | 'aria-labelledby'> & {
  'aria-label'?: string
  'aria-labelledby'?: string
}

function Content({'aria-label': label, 'aria-labelledby': labelledby, children, ...rest}: ContentProps) {
  const {titleId} = useDialog()
  const contentLabelId = useId()

  if (label) {
    return (
      <ScrollableRegion aria-label={label} {...rest}>
        {children}
      </ScrollableRegion>
    )
  }

  if (labelledby) {
    return (
      <ScrollableRegion aria-labelledby={labelledby} {...rest}>
        {children}
      </ScrollableRegion>
    )
  }

  return (
    <>
      <VisuallyHidden id={contentLabelId}>content</VisuallyHidden>
      <ScrollableRegion aria-labelledby={`${titleId} ${contentLabelId}`} {...rest}>
        {children}
      </ScrollableRegion>
    </>
  )
}

export {Root, Trigger, Dialog, Close, Heading, Content}
export type {RootProps, TriggerProps, DialogProps, CloseProps, HeadingProps, ContentProps}
