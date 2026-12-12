import React from 'react'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {mergeProps} from '../../utils/mergeProps'
import {reactMajorVersion} from '../../utils/environment'
import type {DistributiveOmit} from '../../utils/modern-polymorphic'
import {PartContext, type PartElementProps, type PartScope, type PartContextValue} from './PartContext'

export type PartRender<Props, State> = React.ReactElement | ((props: Props, state: State) => React.ReactElement)

export type PartProps<Element extends React.ElementType, OwnProps, State> = DistributiveOmit<
  React.ComponentPropsWithRef<Element>,
  keyof OwnProps | 'as' | 'render'
> &
  OwnProps &
  ({as?: Element; render?: never} | {as?: never; render: PartRender<React.ComponentPropsWithRef<Element>, State>})

export interface PartComponent<Element extends React.ElementType, OwnProps, State>
  extends React.ForwardRefExoticComponent<PartProps<Element, OwnProps, State>> {
  <As extends React.ElementType>(
    props: DistributiveOmit<React.ComponentPropsWithRef<As>, keyof OwnProps | 'as' | 'render'> &
      OwnProps & {as: As; render?: never},
  ): React.ReactElement | null
}

export function Part<Props, State>({
  as,
  render,
  defaultAs,
  state,
  children,
  elementRef,
  scope,
}: {
  as?: React.ElementType
  render?: PartRender<Props, State>
  defaultAs: React.ElementType
  state: State
  children: React.ReactNode
  elementRef?: React.Ref<HTMLElement>
  scope?: PartScope
}) {
  if (as && render) throw new Error('A part accepts either as or render, not both.')
  const value: PartContextValue = {
    as: as ?? defaultAs,
    elementRef,
    scope,
    // The public part fixes the props and state types; the DOM bridge is shared.
    render: typeof render === 'function' ? props => render(props as Props, state) : render,
  }
  return <PartContext.Provider value={value}>{children}</PartContext.Provider>
}

export const PartElement = React.forwardRef<HTMLElement, PartElementProps>(function PartElement(props, forwardedRef) {
  const context = React.useContext(PartContext)
  if (!context) throw new Error('PartElement must be rendered inside a Part.')
  // eslint-disable-next-line primer-local/element-type-check -- An explicit render target, not child discovery.
  const target = React.isValidElement<PartElementProps>(context.render) ? context.render : null
  const targetRef = target
    ? reactMajorVersion >= 19
      ? target.props.ref
      : (target as React.ReactElement & {ref?: React.Ref<HTMLElement>}).ref
    : undefined
  if (typeof targetRef === 'string') throw new Error('A part render target must use an object or callback ref.')
  const ref = useMergedRefs(useMergedRefs(forwardedRef, context.elementRef), targetRef)
  const merged = {...mergeProps(props, target?.props ?? {}), ref}
  const element = target
    ? // eslint-disable-next-line @eslint-react/no-clone-element -- The element-form render contract merges props onto the supplied target.
      React.cloneElement(target, merged)
    : typeof context.render === 'function'
      ? context.render(merged)
      : React.createElement(context.as, merged)
  // eslint-disable-next-line primer-local/element-type-check -- A render target must accept DOM props and a ref.
  if (element.type === React.Fragment)
    throw new Error('A part render target must accept DOM props and a ref, not a Fragment.')
  return <PartContext.Provider value={null}>{element}</PartContext.Provider>
})
