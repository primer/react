import React from 'react'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {isExperimentalReactVersion, reactMajorVersion} from '../../utils/environment'
import {mergeProps} from '../../utils/mergeProps'
import type {DistributiveOmit} from '../../utils/modern-polymorphic'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../../utils/polymorphic'

export type TargetComponentProps<As extends React.ElementType> =
  As extends PolymorphicForwardRefComponent<infer E, infer P>
    ? React.JSX.LibraryManagedAttributes<
        As,
        Omit<React.ComponentPropsWithRef<E extends React.ElementType ? E : never>, keyof P> & P
      >
    : React.JSX.LibraryManagedAttributes<As, React.ComponentPropsWithRef<As>>

export type PartRenderProp<RenderProps, State> =
  | React.ReactElement
  | ((props: RenderProps, state: State) => React.ReactElement)

type PropsWithRef<Props, DefaultElement extends React.ElementType> =
  Props extends React.RefAttributes<unknown> ? Props : Props & React.RefAttributes<React.ComponentRef<DefaultElement>>

type SupportedTargetProps<As extends React.ElementType> = Exclude<
  TargetComponentProps<As>,
  {as: unknown} | {render: unknown}
>

type IsUnion<T, Whole = T> = T extends Whole ? ([Whole] extends [T] ? false : true) : never

type RequiredKeys<T> = T extends unknown
  ? {[Key in keyof T]-?: Record<never, never> extends Pick<T, Key> ? never : Key}[keyof T]
  : never

type UnsupportedTargets<As extends React.ElementType> = As extends React.ElementType
  ? [SupportedTargetProps<As>] extends [never]
    ? As
    : never
  : never

type UnionToIntersection<T> = (T extends unknown ? (value: T) => void : never) extends (value: infer Result) => void
  ? Result
  : never

type RequiredTargetOwnProps<Props, OwnProps, Shared = UnionToIntersection<Props>> = Pick<
  Shared,
  Extract<RequiredKeys<Props>, keyof OwnProps & keyof Shared>
>

// A union target needs props accepted by every possible element.
type SharedTargetProps<
  Target extends React.ElementType,
  OwnProps,
  Props = SupportedTargetProps<Target>,
  Shared = UnionToIntersection<Props>,
> = [UnsupportedTargets<Target>] extends [never]
  ? Exclude<RequiredKeys<Props>, keyof Props> extends never
    ? Pick<Shared, Exclude<keyof Props & keyof Shared, keyof OwnProps | 'as' | 'render'>>
    : never
  : never

type TargetProps<
  DefaultElement extends React.ElementType,
  OwnProps,
  As extends React.ElementType,
  Target extends React.ElementType = [As] extends [never]
    ? DefaultElement
    : React.ElementType extends As
      ? DefaultElement
      : As,
> = (true extends IsUnion<Target>
  ? SharedTargetProps<Target, OwnProps>
  : DistributiveOmit<SupportedTargetProps<Target>, keyof OwnProps | 'as' | 'render'>) &
  ([Target] extends [DefaultElement] ? object : RequiredTargetOwnProps<SupportedTargetProps<Target>, OwnProps>)

export type PartAsProps<
  DefaultElement extends React.ElementType,
  OwnProps,
  As extends React.ElementType = DefaultElement,
> = OwnProps &
  TargetProps<DefaultElement, OwnProps, As> & {
    /**
     * Render the part as a different element or component. Cannot be combined with `render`.
     * A non-default target type needs a defined `as` value; otherwise the default element renders.
     * Custom targets cannot require their own `as` or `render` props.
     * A value typed as `React.ElementType` must be narrowed to a specific target.
     */
    as?: React.ElementType extends As ? never : As
    render?: never
  }

export type PartRenderElementProps<
  DefaultElement extends React.ElementType,
  OwnProps,
  RenderProps,
  State,
  As extends React.ElementType = DefaultElement,
> = OwnProps &
  DistributiveOmit<
    React.JSX.LibraryManagedAttributes<DefaultElement, React.ComponentPropsWithoutRef<DefaultElement>>,
    keyof OwnProps | 'as' | 'render'
  > &
  React.RefAttributes<React.ComponentRef<DefaultElement>> & {
    as?: As & never
    /**
     * Replace the default element with a custom element or render function receiving merged props and state.
     * The part's native props and ref are typed for its default element. For a different target, set
     * target-specific handlers and refs on the supplied element. Cannot be combined with `as`.
     * Refs on the supplied element must be object or callback refs, not legacy string refs.
     */
    render: PartRenderProp<PropsWithRef<RenderProps, DefaultElement>, State>
  }

export type PolymorphicRenderProps<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.JSX.LibraryManagedAttributes<DefaultElement, React.ComponentPropsWithRef<DefaultElement>>,
  State = Record<string, never>,
  As extends React.ElementType = DefaultElement,
> = PartAsProps<DefaultElement, OwnProps, As> | PartRenderElementProps<DefaultElement, OwnProps, RenderProps, State, As>

export interface PolymorphicRenderComponent<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.JSX.LibraryManagedAttributes<DefaultElement, React.ComponentPropsWithRef<DefaultElement>>,
  State = Record<string, never>,
  AllowedAs extends React.ElementType = React.ElementType,
> {
  // Infer the target from `as` only; otherwise use the concrete default overload.
  <As extends AllowedAs = never>(
    props: PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State, As> & {as?: As},
  ): React.ReactElement | null
  // An object ref to a supertype, such as HTMLElement, can safely receive the default element.
  <Ref extends React.RefObject<unknown>>(
    props: Omit<PartRenderElementProps<DefaultElement, OwnProps, RenderProps, State>, 'ref'> & {
      ref: Ref & (React.ComponentRef<DefaultElement> extends NonNullable<NoInfer<Ref['current']>> ? unknown : never)
    },
  ): React.ReactElement | null
  (props: PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State>): React.ReactElement | null
  displayName?: string
}

export function getElementRef<T extends Element = HTMLElement>(element: React.ReactElement): React.Ref<T> | undefined {
  const ref =
    reactMajorVersion > 18
      ? (element.props as {ref?: React.Ref<T> | string}).ref
      : (element as unknown as {ref?: React.Ref<T> | string}).ref
  if (typeof ref === 'string') {
    throw new Error('String refs are not supported on `render` elements. Use an object or callback ref instead.')
  }
  return ref
}

function supportsDeferredFlightElements(): boolean {
  return reactMajorVersion >= 19 || isExperimentalReactVersion
}

function isDeferredFlightElement(value: unknown): boolean {
  return (
    supportsDeferredFlightElements() &&
    typeof value === 'object' &&
    value !== null &&
    '$$typeof' in value &&
    value.$$typeof === Symbol.for('react.lazy')
  )
}

function isFragmentTarget(target: unknown): boolean {
  // eslint-disable-next-line primer-local/element-type-check
  return target === React.Fragment || (React.isValidElement(target) && target.type === React.Fragment)
}

function canSetDataComponent(
  renderElement: React.ReactElement | undefined,
  hasRenderCallback: boolean,
  Component: React.ElementType,
): boolean {
  if (renderElement) return typeof renderElement.type === 'string'
  return hasRenderCallback || typeof Component === 'string'
}

function resolveRenderProp<RenderProps, State>(
  render: PartRenderProp<RenderProps, State> | undefined,
): PartRenderProp<RenderProps, State> | undefined
function resolveRenderProp(render: unknown): unknown
function resolveRenderProp(render: unknown): unknown {
  if (!isDeferredFlightElement(render)) {
    return render
  }

  // React Flight can defer an element passed to a client component; forEach unwraps it without changing its key.
  let resolved: React.ReactNode
  let count = 0
  // eslint-disable-next-line github/array-foreach, @eslint-react/no-children-for-each
  React.Children.forEach(render as React.ReactNode, child => {
    if (count === 0) resolved = child
    count++
  })
  return count === 1 ? resolved : render
}

export function getRenderElementProps<Props extends object = React.HTMLAttributes<HTMLElement>>(
  render: unknown,
): Omit<Props, 'ref'> | undefined {
  const resolvedRender = resolveRenderProp(render)
  // This checks the explicit render target, not child-type recognition.
  // eslint-disable-next-line primer-local/element-type-check
  if (!React.isValidElement<Props & {ref?: unknown}>(resolvedRender)) {
    return undefined
  }
  const props = {...resolvedRender.props}
  delete props.ref
  return props
}

export function validateRenderProp(partName: string, asProp: unknown, render: unknown): void {
  if (asProp !== undefined && render !== undefined) {
    throw new Error(`${partName} cannot use both \`as\` and \`render\`.`)
  }

  const resolvedRender = resolveRenderProp(render)
  const isRenderElement = resolvedRender !== undefined && typeof resolvedRender !== 'function'
  // This is the explicit render target, not child-type recognition.
  // eslint-disable-next-line primer-local/element-type-check
  if (isRenderElement && !React.isValidElement(resolvedRender)) {
    throw new Error(`${partName} \`render\` must be a React element or a render function.`)
  }

  if (isFragmentTarget(asProp) || isFragmentTarget(resolvedRender)) {
    throw new Error(`${partName} needs an element that accepts props and a ref.`)
  }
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

  const resolvedRender = resolveRenderProp(render)
  const renderElement = typeof resolvedRender === 'function' ? undefined : resolvedRender
  const renderElementRef = renderElement ? getElementRef<Element>(renderElement) : undefined
  const mergedRef = useMergedRefs(internalRef, useMergedRefs(ref, renderElementRef))

  const Component: React.ElementType = asProp ?? defaultElement
  const selectorValue = dataComponent === undefined ? partName : dataComponent
  const canSetSelector = canSetDataComponent(renderElement, typeof resolvedRender === 'function', Component)
  const basePrimerProps =
    canSetSelector && selectorValue !== null ? {'data-component': selectorValue, ...primerProps} : primerProps

  const renderElementProps = getRenderElementProps(renderElement)
  const mergedProps = mergeProps(mergeProps(basePrimerProps, consumerProps), renderElementProps ?? {})
  const elementProps = {...mergedProps, ...forcedProps, ref: mergedRef} as unknown as RenderProps

  if (typeof resolvedRender === 'function') {
    return resolvedRender(elementProps, state)
  }

  if (renderElement) {
    // Cloning the explicit render target is required to merge the part's props and refs onto it.
    // eslint-disable-next-line @eslint-react/no-clone-element
    return React.cloneElement(renderElement, elementProps)
  }

  return React.createElement(Component, elementProps)
}
