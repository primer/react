import React from 'react'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {mergeProps} from '../../utils/mergeProps'
import type {DistributiveOmit} from '../../utils/modern-polymorphic'
import {
  canSetDataComponent,
  getElementRef,
  getRenderElementProps,
  resolveRenderProp,
  validateRenderProp,
  type PartRenderProp,
} from '../utils/renderPart'

type DataAttributes = {[key: `data-${string}`]: unknown}

type KeysOfUnion<T> = T extends unknown ? keyof T : never

// Render callback prop types take precedence over the HTML attribute fallback.
export type RenderPartProps<RenderProps extends object, State> = Omit<
  React.AllHTMLAttributes<HTMLElement>,
  'as' | KeysOfUnion<RenderProps>
> &
  DataAttributes & {
    partOptions: {
      /** Part name used in errors and as the default `data-component` value. */
      name: string
      /** Element rendered when neither `as` nor `render` is provided. Defaults to `'div'`. */
      defaultElement?: React.ElementType
      as?: React.ElementType
      render?: PartRenderProp<RenderProps, State>
      /** Selector applied to host elements and render functions. Defaults to `name`; `null` omits it. */
      dataComponent?: string | null
    } & (undefined extends State ? {state?: State} : {state: State})
    ref?: React.Ref<unknown>
  } & DistributiveOmit<NoInfer<RenderProps>, 'ref'>

// An explicit aria-label replaces the part's aria-labelledby, which would otherwise take precedence.
function withoutReplacedName(props: Record<string, unknown>, renderElementProps: Record<string, unknown>) {
  if (renderElementProps['aria-label'] !== undefined) {
    const rest = {...props}
    delete rest['aria-labelledby']
    return rest
  }
  return props
}

function getSelectorProps(
  value: string | null,
  renderElement: React.ReactElement | undefined,
  hasRenderCallback: boolean,
  Component: React.ElementType,
) {
  return value !== null && canSetDataComponent(renderElement, hasRenderCallback, Component)
    ? {'data-component': value}
    : undefined
}

const RenderPartImpl = React.forwardRef<unknown, Omit<RenderPartProps<object, unknown>, 'ref'>>(function RenderPart(
  {partOptions: {name, defaultElement = 'div', as: asProp, render, state, dataComponent}, ...props},
  ref,
) {
  validateRenderProp(name, asProp, render)

  const resolvedRender = resolveRenderProp(render)
  const renderCallback = typeof resolvedRender === 'function' ? resolvedRender : undefined
  const renderElement = resolvedRender && !renderCallback ? (resolvedRender as React.ReactElement) : undefined
  const Component = asProp ?? defaultElement

  const mergedRef = useMergedRefs(ref, renderElement ? getElementRef(renderElement) : undefined)
  const renderElementProps = (getRenderElementProps(renderElement) ?? {}) as Record<string, unknown>
  const selectorProps = getSelectorProps(
    dataComponent === undefined ? name : dataComponent,
    renderElement,
    !!renderCallback,
    Component,
  )
  const elementProps = {
    ...mergeProps({...selectorProps, ...withoutReplacedName(props, renderElementProps)}, renderElementProps),
    ref: mergedRef,
  }

  if (renderCallback) return renderCallback(elementProps, state)
  // Cloning the explicit render target is required to merge the part's props and refs onto it.
  // eslint-disable-next-line @eslint-react/no-clone-element
  if (renderElement) return React.cloneElement(renderElement, elementProps)
  return <Component {...elementProps} />
})

/**
 * Renders a part's `as` target, `render` target or default element. Keep internal part metadata in
 * `partOptions`, after any spread of consumer props. Props on a `render` element are merged last
 * with `mergeProps`, and the part's ref is merged with the element's ref.
 */
export const RenderPart = RenderPartImpl as <RenderProps extends object, State>(
  props: RenderPartProps<RenderProps, State>,
) => React.ReactElement | null
