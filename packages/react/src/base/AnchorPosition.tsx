import React from 'react'
import {useRender} from '../hooks/useRender'
import type {RenderComponentProps} from '../hooks/useRender'
import {mergeProps} from '../utils/mergeProps'
import {AnchorPositionContext, useAnchorPositionContext} from './AnchorPositionContext'
import {useAnchorPosition} from './useAnchorPosition'
import type {
  Alignment,
  AnchorName,
  AnchorPositionTargetOptions,
  FallbackStrategy,
  Placement,
  UseAnchorPositionConfig,
} from './useAnchorPosition'

type RootProps = React.PropsWithChildren<UseAnchorPositionConfig>

type AnchorProps = RenderComponentProps<'div'>

type TargetProps = RenderComponentProps<'div'> & AnchorPositionTargetOptions

function Root({anchorName: customAnchorName, children}: RootProps) {
  const value = useAnchorPosition({anchorName: customAnchorName})

  return <AnchorPositionContext.Provider value={value}>{children}</AnchorPositionContext.Provider>
}

const Anchor = React.forwardRef<HTMLElement, AnchorProps>(function Anchor({render, ...rest}, forwardedRef) {
  const {getAnchorProps} = useAnchorPositionContext()

  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps(getAnchorProps(), rest),
    ref: forwardedRef,
  })
})

const Target = React.forwardRef<HTMLElement, TargetProps>(function Target(
  {alignment = 'start', fallbackStrategy = 'default', gap, placement = 'below', render, ...rest},
  forwardedRef,
) {
  const {getTargetProps} = useAnchorPositionContext()

  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps(
      getTargetProps({
        alignment,
        fallbackStrategy,
        gap,
        placement,
      }),
      rest,
    ),
    ref: forwardedRef,
  })
})

export {Root, Anchor, Target}
export type {RootProps, AnchorProps, TargetProps, AnchorName, Placement, Alignment, FallbackStrategy}
