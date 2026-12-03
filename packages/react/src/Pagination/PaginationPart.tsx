import React from 'react'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {reactMajorVersion} from '../utils/environment'
import {invariant} from '../utils/invariant'
import {mergeProps} from '../utils/mergeProps'
import type {DistributiveOmit} from '../utils/modern-polymorphic'

type RenderProps = React.HTMLAttributes<HTMLElement> &
  Pick<React.AnchorHTMLAttributes<HTMLElement>, 'href' | 'rel'> &
  Pick<React.ButtonHTMLAttributes<HTMLElement>, 'disabled' | 'type'>

type Render<State> =
  | React.ReactElement
  | ((props: RenderProps & {ref?: React.RefCallback<HTMLElement>}, state: State) => React.ReactElement)

type AsProps<OwnProps, As extends React.ElementType> = OwnProps & {
  as: As
  render?: never
} & DistributiveOmit<React.ComponentPropsWithRef<NoInfer<As>>, keyof OwnProps | 'as'>

type DefaultProps<Default extends React.ElementType, OwnProps, State> = OwnProps &
  (
    | ({as?: never; render?: never} & Omit<React.ComponentPropsWithRef<Default>, keyof OwnProps>)
    | ({
        as?: never
        render: Render<State>
        ref?: React.Ref<HTMLElement>
      } & Omit<React.ComponentPropsWithoutRef<Default>, keyof OwnProps>)
  )

export type PaginationPartProps<Default extends React.ElementType, OwnProps, State, As extends React.ElementType> =
  | DefaultProps<Default, OwnProps, State>
  | AsProps<OwnProps, As>

export type PaginationPartComponent<Default extends React.ElementType, OwnProps, State> = {
  <As extends React.ElementType>(props: AsProps<OwnProps, As>): React.ReactElement | null
  (props: DefaultProps<Default, OwnProps, State>): React.ReactElement | null
}

export type PartOptions<State> = RenderProps & {as?: React.ElementType; render?: Render<State>}

type ElementProps = RenderProps & {'data-component'?: string; ref?: React.Ref<HTMLElement>}

export function useRenderPaginationPart<State>(
  name: string,
  defaultElement: React.ElementType,
  componentProps: RenderProps,
  {as, render, ...props}: PartOptions<State>,
  state: State,
  forwardedRef: React.Ref<HTMLElement>,
) {
  const element = React.isValidElement<ElementProps>(render) ? render : undefined
  const elementRef = element
    ? reactMajorVersion === 18
      ? (element as typeof element & {ref?: React.Ref<HTMLElement>}).ref
      : element.props.ref
    : undefined
  const mergedRef = useMergedRefs(forwardedRef, elementRef)
  const ref = forwardedRef && elementRef ? mergedRef : (forwardedRef ?? elementRef ?? undefined)

  if (as !== undefined && render !== undefined) {
    const message = `${name}: Pass either \`as\` or \`render\`, not both.`
    invariant(false, message)
    throw new Error(message)
  }

  const merged: ElementProps = mergeProps(componentProps, props)
  const target = element?.type ?? as ?? defaultElement
  if (typeof render !== 'function' && typeof target === 'string') {
    merged['data-component'] = name
  }

  if (typeof render === 'function') {
    const output = render({...merged, ref: forwardedRef ? mergedRef : undefined}, state)
    return typeof output.type === 'string' && !Object.hasOwn(output.props as object, 'data-component')
      ? React.cloneElement(output as React.ReactElement<ElementProps>, {'data-component': name})
      : output
  }

  if (element) {
    const elementProps = {...element.props}
    delete elementProps.ref
    return React.cloneElement(element, {...mergeProps(merged, elementProps), ref})
  }

  return React.createElement(as ?? defaultElement, {...merged, ref})
}
