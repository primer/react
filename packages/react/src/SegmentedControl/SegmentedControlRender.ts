import React from 'react'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {reactMajorVersion} from '../utils/environment'
import {invariant} from '../utils/invariant'
import {mergeProps} from '../utils/mergeProps'

type RenderProps<Tag> = Tag extends React.ElementType ? React.ComponentPropsWithRef<Tag> : never

export type PartRender<Tag extends React.ElementType, State> =
  | React.ReactElement
  | ((props: RenderProps<Tag>, state: State) => React.ReactElement)

export type PartProps<Tag extends React.ElementType, Props, State> = Props &
  Omit<RenderProps<Tag>, keyof Props> &
  ({as?: Tag; render?: never} | {as?: never; render: PartRender<Tag, State>})

export interface PolymorphicPart<
  Default extends React.ElementType,
  Props,
  State,
  Tags extends keyof React.JSX.IntrinsicElements,
  DefaultProps = unknown,
> {
  <As extends Tags | React.JSXElementConstructor<never>>(
    props: Props & Omit<RenderProps<As>, keyof Props | 'as' | 'render'> & {as: As; render?: never},
  ): React.ReactElement | null
  (props: PartProps<Default, Props & DefaultProps, State>): React.ReactElement | null
  displayName?: string
}

export function getRenderElementProps(render: unknown) {
  return React.isValidElement<Record<string, unknown>>(render) ? render.props : undefined
}

export function useSegmentedControlRender<Tag extends keyof React.JSX.IntrinsicElements, State>(
  tag: Tag,
  as: Tag | undefined,
  render: PartRender<Tag, State> | undefined,
  props: React.ComponentPropsWithoutRef<Tag> & {'data-component'?: string},
  state: State,
  ref: React.Ref<React.ComponentRef<Tag>>,
) {
  invariant(!(as !== undefined && render !== undefined), 'SegmentedControl parts cannot accept both `as` and `render`.')
  invariant(
    !React.isValidElement(render) || render.type !== React.Fragment,
    'A SegmentedControl `render` target cannot be a Fragment.',
  )

  const element = React.isValidElement(render) ? render : undefined
  const renderRef =
    reactMajorVersion > 18
      ? (getRenderElementProps(element)?.ref as React.Ref<React.ComponentRef<Tag>> | undefined)
      : (element as {ref?: React.Ref<React.ComponentRef<Tag>>} | undefined)?.ref
  const mergedRef = useMergedRefs(ref, renderRef ?? null)
  const elementProps = {...props, ref: mergedRef} as RenderProps<Tag>

  if (typeof render === 'function') return render(elementProps, state)
  if (element)
    return React.cloneElement(element, {...mergeProps(elementProps, element.props as object), ref: mergedRef})

  return React.createElement(as ?? tag, elementProps)
}
