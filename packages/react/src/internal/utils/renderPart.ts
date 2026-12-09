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

// Render functions receive the part's ref. Legacy string refs are excluded because the part always passes a merged ref.
type PropsWithRef<Props, DefaultElement extends React.ElementType> = Omit<Props, 'ref'> & {
  ref?: 'ref' extends keyof Props
    ? Props extends {ref?: infer Ref}
      ? Exclude<Ref, string | undefined>
      : never
    : React.Ref<React.ComponentRef<DefaultElement>>
}

// Only targets compatible with the default element may omit `as`; otherwise the default element would render.
type RequiredAs<DefaultElement extends React.ElementType, As extends React.ElementType> = [As] extends [DefaultElement]
  ? unknown
  : React.ElementType extends As
    ? unknown
    : {as: string | object}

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
  TargetProps<DefaultElement, OwnProps, As> &
  RequiredAs<DefaultElement, As> & {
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

function getRenderElementProps(renderElement: React.ReactElement | undefined): object | undefined {
  if (!renderElement) return undefined
  // Copy before deleting so React 18's warning getter for `props.ref` is never read.
  const props: {ref?: unknown} = {...(renderElement.props as object)}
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

const renderTargetKey = '__primerRenderTarget'

type RenderTargetValue = {
  render: ((props: object, state: unknown) => React.ReactElement) | React.ReactElement
  state: unknown
}

// Module-level so `part.Component` keeps the same identity across renders.
const RenderTarget = React.forwardRef<unknown, {[renderTargetKey]: RenderTargetValue}>(function RenderTarget(
  {[renderTargetKey]: target, ...props},
  ref,
) {
  const elementProps = {...props, ref}
  if (typeof target.render === 'function') {
    return target.render(elementProps, target.state)
  }
  // Cloning the explicit render target is required to merge the part's props and refs onto it.
  // eslint-disable-next-line @eslint-react/no-clone-element
  return React.cloneElement(target.render, elementProps)
})

type PartProps<Props, Element> = Omit<Props, 'ref'> & {ref: React.Ref<Element>}

export type PartDefaults<Props> = Partial<Props> | ((incoming: Partial<Props>) => Partial<Props>)

export interface UsePartOptions<Props extends object, State, Element> {
  /** Element rendered when neither `as` nor `render` is provided. */
  defaultElement: React.ElementType
  as?: React.ElementType
  render?: PartRenderProp<Props, State>
  /** The consumer's remaining props, without `as` and `render`. */
  props: object
  state: State
  ref?: React.Ref<Element>
  /** Selector applied to host elements and render functions. Defaults to the part name; `null` omits it. */
  dataComponent?: string | null
}

export interface Part<Props extends object, Element> {
  /** The element to render: the `as` target, the default element, or a stable wrapper for `render`. */
  Component: React.ElementType
  hasRender: boolean
  /**
   * Merges the part's defaults with consumer and render element props, in that order, and adds the merged ref.
   * Pass a function to choose defaults from the incoming consumer and render element props.
   * Spread the result onto `Component`; props placed after the spread cannot be overridden.
   */
  getProps: (defaults?: PartDefaults<Props>) => PartProps<Props, Element>
}

export function usePart<
  Props extends object = React.HTMLAttributes<HTMLElement>,
  State = undefined,
  Element = HTMLElement,
>(
  partName: string,
  {
    defaultElement,
    as: asProp,
    render,
    props: consumerProps,
    state,
    ref,
    dataComponent,
  }: UsePartOptions<Props, State, Element>,
): Part<Props, Element> {
  validateRenderProp(partName, asProp, render)

  const resolvedRender = resolveRenderProp(render)
  const hasRenderCallback = typeof resolvedRender === 'function'
  const renderElement = resolvedRender && !hasRenderCallback ? (resolvedRender as React.ReactElement) : undefined
  const renderElementRef = renderElement ? getElementRef(renderElement) : undefined
  const mergedRef = useMergedRefs<Element>(ref, renderElementRef as React.Ref<Element> | undefined)

  const Component: React.ElementType = resolvedRender ? RenderTarget : (asProp ?? defaultElement)
  const selectorValue = dataComponent === undefined ? partName : dataComponent
  const selectorProps =
    selectorValue !== null && canSetDataComponent(renderElement, hasRenderCallback, asProp ?? defaultElement)
      ? {'data-component': selectorValue}
      : undefined
  const targetProps = resolvedRender
    ? {[renderTargetKey]: {render: resolvedRender, state} as RenderTargetValue}
    : undefined
  const renderElementProps = getRenderElementProps(renderElement)

  const getProps = (defaults: PartDefaults<Props> = {}) => {
    const incoming = mergeProps(consumerProps, renderElementProps ?? {}) as Partial<Props>
    const resolvedDefaults = typeof defaults === 'function' ? defaults(incoming) : defaults
    return {
      ...mergeProps({...selectorProps, ...resolvedDefaults}, incoming),
      ...targetProps,
      ref: mergedRef,
    } as unknown as PartProps<Props, Element>
  }

  return {Component, hasRender: resolvedRender !== undefined, getProps}
}
