import React from 'react'
import {clsx} from 'clsx'
import {RenderPart} from '../../internal/components/RenderPart'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {
  TextInputGroupContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'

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
  const {state, options, leadingId, trailingId} = useTextInputContext()
  const group = React.useContext(TextInputGroupContext)
  return (
    <RenderPart
      aria-hidden="true"
      {...props}
      ref={forwardedRef}
      className={clsx('TextInput-icon', className)}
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
            id={position === 'leading' ? leadingId : trailingId}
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

export const TextInputLeadingVisual = React.forwardRef<HTMLSpanElement, TextInputVisualProps>(
  function TextInputLeadingVisual(props, ref) {
    return <TextInputVisual {...props} position="leading" forwardedRef={ref} />
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>

export const TextInputTrailingVisual = React.forwardRef<HTMLSpanElement, TextInputVisualProps>(
  function TextInputTrailingVisual(props, ref) {
    return <TextInputVisual {...props} position="trailing" forwardedRef={ref} />
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
