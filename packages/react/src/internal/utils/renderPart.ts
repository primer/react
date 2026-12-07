import React from 'react'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {reactMajorVersion} from '../../utils/environment'
import {invariant} from '../../utils/invariant'
import {mergeProps} from '../../utils/mergeProps'
import type {DistributiveOmit} from '../../utils/modern-polymorphic'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../../utils/polymorphic'

export type TargetComponentProps<As extends React.ElementType> =
  As extends PolymorphicForwardRefComponent<infer E, infer P>
    ? DistributiveOmit<React.ComponentPropsWithRef<E extends React.ElementType ? E : never>, keyof P> & P
    : React.ComponentPropsWithRef<As>

export type PartRenderProp<RenderProps, State> =
  | React.ReactElement
  | ((props: RenderProps, state: State) => React.ReactElement)

export type PartAsProps<
  DefaultElement extends React.ElementType,
  OwnProps,
  As extends React.ElementType = DefaultElement,
> = OwnProps &
  DistributiveOmit<
    TargetComponentProps<React.ElementType extends As ? DefaultElement : As>,
    keyof OwnProps | 'as' | 'render'
  > & {
    /**
     * Render the part as a different element or component. Cannot be combined with `render`.
     */
    as?: As
    render?: never
  }

export type PartRenderElementProps<
  DefaultElement extends React.ElementType,
  OwnProps,
  RenderProps,
  State,
  As extends React.ElementType = DefaultElement,
> = OwnProps &
  DistributiveOmit<React.ComponentPropsWithoutRef<DefaultElement>, keyof OwnProps | 'as' | 'render'> &
  React.RefAttributes<HTMLElement> & {
    as?: As & never
    /**
     * Replace the default element with a custom element or render function receiving merged props and state. Cannot be combined with `as`.
     */
    render: PartRenderProp<RenderProps, State>
  }

export type PolymorphicRenderProps<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.HTMLAttributes<HTMLElement>,
  State = Record<string, never>,
  As extends React.ElementType = DefaultElement,
> = PartAsProps<DefaultElement, OwnProps, As> | PartRenderElementProps<DefaultElement, OwnProps, RenderProps, State, As>

export interface PolymorphicRenderComponent<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.HTMLAttributes<HTMLElement>,
  State = Record<string, never>,
  AllowedAs extends React.ElementType = React.ElementType,
> {
  // Infer the target from `as` only; otherwise use the concrete default overload.
  <As extends AllowedAs = never>(
    props: PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State, NoInfer<As>> & {as?: As},
  ): React.ReactElement | null
  (props: PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State>): React.ReactElement | null
  displayName?: string
}

export function getElementRef<T extends Element = HTMLElement>(element: React.ReactElement): React.Ref<T> | undefined {
  return reactMajorVersion > 18
    ? (element.props as {ref?: React.Ref<T>}).ref
    : (element as unknown as {ref?: React.Ref<T>}).ref
}

export function getRenderElementProps<Props extends object = React.HTMLAttributes<HTMLElement>>(
  render: unknown,
): Omit<Props, 'ref'> | undefined {
  if (!React.isValidElement<Props & {ref?: unknown}>(render)) {
    return undefined
  }
  const props = {...render.props}
  delete props.ref
  return props
}

export function validateRenderProp(partName: string, asProp: unknown, render: unknown): void {
  invariant(!(asProp !== undefined && render !== undefined), `${partName} cannot use both \`as\` and \`render\`.`)
  invariant(
    asProp !== React.Fragment && !(React.isValidElement(render) && render.type === React.Fragment),
    `${partName} needs an element that accepts props and a ref.`,
  )
}

export interface UseRenderPartOptions<
  RenderProps extends React.HTMLAttributes<HTMLElement>,
  State,
  Element extends HTMLElement = HTMLElement,
> {
  partName: string
  defaultElement: React.ElementType
  as?: React.ElementType
  render?: PartRenderProp<RenderProps, State>
  primerProps: RenderProps
  consumerProps: React.HTMLAttributes<HTMLElement>
  forcedProps?: Partial<NoInfer<RenderProps>>
  state: State
  ref?: React.Ref<Element>
  internalRef?: React.Ref<Element>
  dataComponent?: string | null
}

export function useRenderPart<
  RenderProps extends React.HTMLAttributes<HTMLElement>,
  State,
  Element extends HTMLElement = HTMLElement,
>({
  partName,
  defaultElement,
  as: asProp,
  render,
  primerProps,
  consumerProps,
  forcedProps,
  state,
  ref,
  internalRef,
  dataComponent,
}: UseRenderPartOptions<RenderProps, State, Element>): React.ReactElement {
  validateRenderProp(partName, asProp, render)

  const renderElement = React.isValidElement<React.HTMLAttributes<HTMLElement>>(render) ? render : undefined
  const renderElementRef = renderElement ? getElementRef<Element>(renderElement) : undefined
  const mergedRef = useMergedRefs(internalRef, useMergedRefs(ref, renderElementRef))

  const Component: React.ElementType = asProp ?? defaultElement
  const isNative = renderElement ? typeof renderElement.type === 'string' : !render && typeof Component === 'string'
  const selectorValue = dataComponent === undefined ? partName : dataComponent
  const basePrimerProps =
    isNative && selectorValue !== null ? {'data-component': selectorValue, ...primerProps} : primerProps

  const renderElementProps = getRenderElementProps(renderElement)
  const mergedProps = mergeProps(mergeProps(basePrimerProps, consumerProps), renderElementProps ?? {})
  const elementProps = {...mergedProps, ...forcedProps, ref: mergedRef} as unknown as RenderProps

  if (typeof render === 'function') {
    return render(elementProps, state)
  }

  return renderElement ? React.cloneElement(renderElement, elementProps) : React.createElement(Component, elementProps)
}
