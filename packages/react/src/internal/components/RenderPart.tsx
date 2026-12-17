import React from 'react'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {mergeProps} from '../../utils/mergeProps'
import type {DistributiveOmit} from '../../utils/modern-polymorphic'
import {
  canSetDataComponent,
  getElementRef,
  getRenderElement,
  getRenderElementProps,
  resolveRenderProp,
  validateRenderProp,
  type PartRenderProp,
} from '../utils/renderPart'
import {joinIds} from '../utils/joinIds'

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
      /** Element rendered when `render` is not provided. Parts pass their own default here. Defaults to `'div'`. */
      as?: React.ElementType
      /** Replaces the `as` element when provided. */
      render?: PartRenderProp<RenderProps, State>
      /** Selector applied to host elements and render functions. Defaults to `name`; `null` omits it. */
      dataComponent?: string | null
      /** Wrap the selected children when the part owns surrounding markup. */
      renderChildren?: (children: React.ReactNode) => React.ReactNode
      /** Field attributes that must agree with the surrounding control. */
      fixedProps?: Pick<
        React.InputHTMLAttributes<HTMLElement>,
        'id' | 'disabled' | 'required' | 'aria-disabled' | 'contentEditable'
      >
      /** Add a render element's `aria-describedby` to the part's, instead of replacing it. */
      joinDescriptions?: boolean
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
  {
    partOptions: {
      name,
      as: Component = 'div',
      render,
      state,
      dataComponent,
      renderChildren,
      fixedProps,
      joinDescriptions,
    },
    ...props
  },
  ref,
) {
  validateRenderProp(name, Component, render)

  const resolvedRender = resolveRenderProp(render)
  const renderCallback = typeof resolvedRender === 'function' ? resolvedRender : undefined
  const renderElement = renderCallback ? undefined : getRenderElement<React.HTMLAttributes<HTMLElement>>(render)

  const mergedRef = useMergedRefs(ref, renderElement ? getElementRef(renderElement) : undefined)
  const renderElementProps = getRenderElementProps(renderElement) ?? {}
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
  if (joinDescriptions) {
    elementProps['aria-describedby'] = joinIds(props['aria-describedby'], renderElementProps['aria-describedby'])
  }
  if (renderChildren) elementProps.children = renderChildren(elementProps.children)
  if (fixedProps) Object.assign(elementProps, fixedProps)

  if (renderCallback) return renderCallback(elementProps, state)
  // Cloning the explicit render target is required to merge the part's props and refs onto it.
  // eslint-disable-next-line @eslint-react/no-clone-element
  if (renderElement) return React.cloneElement(renderElement, elementProps)
  return <Component {...elementProps} />
})

/**
 * Renders a part's `render` target, or its `as` element when `render` is not provided. Keep internal part metadata in
 * `partOptions`, after any spread of consumer props. Props on a `render` element are merged last
 * with `mergeProps`, and the part's ref is merged with the element's ref.
 */
export const RenderPart = RenderPartImpl as <RenderProps extends object, State>(
  props: RenderPartProps<RenderProps, State>,
) => React.ReactElement | null
