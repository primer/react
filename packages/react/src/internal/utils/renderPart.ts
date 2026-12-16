import React from 'react'
import {isExperimentalReactVersion, reactMajorVersion} from '../../utils/environment'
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
type PropsWithRef<Props, DefaultElement extends React.ElementType> = Props extends unknown
  ? Omit<Props, 'ref'> & {
      ref?: 'ref' extends keyof Props
        ? Props extends {ref?: infer Ref}
          ? Exclude<Ref, string | undefined>
          : never
        : React.Ref<React.ComponentRef<DefaultElement>>
    }
  : never

// Only targets compatible with the default element may omit `as`; otherwise the default element would render.
type RequiredAs<DefaultElement extends React.ElementType, As extends React.ElementType> = [As] extends [DefaultElement]
  ? unknown
  : React.ElementType extends As
    ? unknown
    : [DefaultAcceptsTarget<DefaultElement, As>] extends [true]
      ? unknown
      : {as: string | object}

type AllKeys<T> = T extends unknown ? keyof T : never

// The default can stand in for a target when the target adds no props, its props fit the default, and the default's ref fits refs typed for the target.
type DefaultAcceptsTarget<DefaultElement extends React.ElementType, As extends React.ElementType> = As extends unknown
  ? [Exclude<AllKeys<TargetComponentProps<As>>, keyof TargetComponentProps<DefaultElement>>] extends [never]
    ? [TargetComponentProps<As>] extends [TargetComponentProps<DefaultElement>]
      ? [React.ComponentRef<DefaultElement>] extends [React.ComponentRef<As>]
        ? true
        : false
      : false
    : false
  : never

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

// Distribute over the target's prop variants to preserve discriminated unions.
type SingleTargetProps<Props, OmittedKeys extends PropertyKey> = Props extends unknown
  ? Omit<Props, OmittedKeys | 'as' | 'render'>
  : never

// A union target needs props accepted by every possible element.
type SharedTargetProps<
  Target extends React.ElementType,
  OwnProps,
  OmittedKeys,
  Props = SupportedTargetProps<Target>,
  Shared = UnionToIntersection<Props>,
> = [UnsupportedTargets<Target>] extends [never]
  ? Exclude<RequiredKeys<Props>, keyof Props> extends never
    ? Pick<Shared, Exclude<(keyof Props | keyof OwnProps) & keyof Shared, OmittedKeys | 'as' | 'render'>>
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
  OmittedKeys extends PropertyKey = [Target] extends [DefaultElement] ? keyof OwnProps : never,
> =
  true extends IsUnion<Target>
    ? SharedTargetProps<Target, OwnProps, OmittedKeys>
    : SingleTargetProps<SupportedTargetProps<Target>, OmittedKeys>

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
    props: DistributiveOmit<PartRenderElementProps<DefaultElement, OwnProps, RenderProps, State>, 'ref'> & {
      ref: Ref & (React.ComponentRef<DefaultElement> extends NonNullable<NoInfer<Ref['current']>> ? unknown : never)
    },
  ): React.ReactElement | null
  (props: PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State>): React.ReactElement | null
  displayName?: string
}

export type RenderPartFunction<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.JSX.LibraryManagedAttributes<DefaultElement, React.ComponentPropsWithRef<DefaultElement>>,
  State = Record<string, never>,
> = React.ForwardRefRenderFunction<
  React.ComponentRef<DefaultElement>,
  PolymorphicRenderProps<DefaultElement, OwnProps, RenderProps, State>
>

/**
 * `forwardRef` for a part that takes `as` and `render`. The ref is typed by the default element.
 * React Compiler only infers components passed to `forwardRef` itself, so start the render function with `'use memo'`.
 */
export function forwardRenderPart<
  DefaultElement extends React.ElementType,
  OwnProps = object,
  RenderProps = React.JSX.LibraryManagedAttributes<DefaultElement, React.ComponentPropsWithRef<DefaultElement>>,
  State = Record<string, never>,
>(render: RenderPartFunction<DefaultElement, OwnProps, RenderProps, State>) {
  // `forwardRef` can't express the `as` and `render` overloads, so the casts live here.
  const component: unknown = React.forwardRef(render as React.ForwardRefRenderFunction<unknown, object>)
  return component as PolymorphicRenderComponent<DefaultElement, OwnProps, RenderProps, State>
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

export function canSetDataComponent(
  renderElement: React.ReactElement | undefined,
  hasRenderCallback: boolean,
  Component: React.ElementType,
): boolean {
  if (renderElement) return typeof renderElement.type === 'string'
  return hasRenderCallback || typeof Component === 'string'
}

export function resolveRenderProp<RenderProps, State>(
  render: PartRenderProp<RenderProps, State> | undefined,
): PartRenderProp<RenderProps, State> | undefined
export function resolveRenderProp(render: unknown): unknown
export function resolveRenderProp(render: unknown): unknown {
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

export function getRenderElement<Props extends object>(render: unknown): React.ReactElement<Props> | undefined {
  const target = resolveRenderProp(render)
  // This examines the explicit render target; its component can still be a wrapper.
  // eslint-disable-next-line primer-local/element-type-check
  return React.isValidElement<Props>(target) ? target : undefined
}

export function getRenderElementProps<Props>(
  renderElement: React.ReactElement<Props> | undefined,
): Omit<Props, 'ref'> | undefined {
  if (!renderElement) return undefined
  // Copy before deleting so React 18's warning getter for `props.ref` is never read.
  const props = {...renderElement.props}
  if (typeof props === 'object' && props !== null && 'ref' in props) delete props.ref
  return props
}

/** The children a part renders. A render element's own `children` replace the part's, matching RenderPart's prop merge. */
export function getRenderedChildren(children: React.ReactNode, render: unknown): React.ReactNode {
  const target = getRenderElementProps(getRenderElement<{children?: React.ReactNode}>(render))
  return target && 'children' in target ? target.children : children
}

export function validateRenderProp(partName: string, asProp: unknown, render: unknown): void {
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
