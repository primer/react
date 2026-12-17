import React from 'react'
import {clsx} from 'clsx'
import {RenderPart} from '../../internal/components/RenderPart'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import type {PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {
  forwardTextInputPart,
  TextInputGroupContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'
import classes from './TextInput.module.css'

export type TextInputVisualProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

function TextInputVisual({
  position,
  forwardedRef,
  as: Component = 'span',
  render,
  children,
  className,
  ...props
}: TextInputVisualProps & {position: 'leading' | 'trailing'; forwardedRef: React.ForwardedRef<HTMLSpanElement>}) {
  const {state, options} = useTextInputContext()
  const group = React.useContext(TextInputGroupContext)
  return (
    <RenderPart
      aria-hidden="true"
      {...props}
      ref={forwardedRef}
      className={clsx(classes.Visual, className)}
      partOptions={{
        name: position === 'leading' ? 'TextInput.LeadingVisual' : 'TextInput.TrailingVisual',
        as: Component,
        render,
        state,
        renderChildren: content => (
          // The input's description references the slot's ID, which consumer IDs on the part don't replace.
          <TextInputInnerVisualSlot
            componentPrefix={null}
            visualPosition={position}
            hasLoadingIndicator={typeof options.loading === 'boolean'}
            showLoadingIndicator={group?.loadingSide === position}
            id={position === 'leading' ? group?.leadingId : group?.trailingId}
          >
            {content === 0 ? '0' : content}
          </TextInputInnerVisualSlot>
        ),
      }}
    >
      {children}
    </RenderPart>
  )
}

export const TextInputLeadingVisual = forwardTextInputPart<'span'>(function TextInputLeadingVisual(props, ref) {
  'use memo'
  return <TextInputVisual {...props} position="leading" forwardedRef={ref} />
})

export const TextInputTrailingVisual = forwardTextInputPart<'span'>(function TextInputTrailingVisual(props, ref) {
  'use memo'
  return <TextInputVisual {...props} position="trailing" forwardedRef={ref} />
})
