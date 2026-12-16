import React from 'react'
import {clsx} from 'clsx'
import VisuallyHidden from '../../_VisuallyHidden'
import {useSlots} from '../../hooks/useSlots'
import {RenderPart} from '../../internal/components/RenderPart'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import TextInputWrapper from '../../internal/components/TextInputWrapper'
import {joinIds} from '../../internal/utils/joinIds'
import {
  getRenderedChildren,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../../internal/utils/renderPart'
import {mergeProps} from '../../utils/mergeProps'
import {
  TextInputGroupContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'
import {TextInputTrailingAction} from './TextInputTrailingAction'
import {TextInputLeadingVisual, TextInputTrailingVisual} from './TextInputVisual'
import {focusInputOnClick, getLoadingSide, isOtherControlClick} from './textInputUtils'
import classes from './TextInput.module.css'

export type TextInputInputGroupProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

export const TextInputInputGroup = React.forwardRef<HTMLSpanElement, TextInputInputGroupProps>(
  function TextInputInputGroup({as: Component = 'span', render, className, children, ...props}, ref) {
    const {state, options, wrapperProps, inputRef, leadingId, trailingId, loadingId} = useTextInputContext()
    const [{leading, trailing, actions}] = useSlots(getRenderedChildren(children, render), {
      leading: TextInputLeadingVisual,
      trailing: TextInputTrailingVisual,
      actions: [TextInputTrailingAction, {multiple: true}],
    })
    const loadingSide = getLoadingSide(state.loading, options.loaderPosition, Boolean(leading))
    const describedBy = joinIds(leading && leadingId, trailing && trailingId, loadingSide && loadingId)
    // Without a visual on its side, Input renders the spinner next to itself, where the configured TextInput puts it.
    const loader = loadingSide && !(loadingSide === 'leading' ? leading : trailing) && (
      <TextInputInnerVisualSlot
        componentPrefix={null}
        visualPosition={loadingSide}
        hasLoadingIndicator
        showLoadingIndicator
      />
    )
    return (
      <TextInputGroupContext.Provider value={{loadingSide, describedBy, loader}}>
        <TextInputWrapper
          {...wrapperProps}
          hasLeadingVisual={Boolean(leading) || loadingSide === 'leading'}
          hasTrailingVisual={Boolean(trailing) || loadingSide === 'trailing'}
          hasTrailingAction={Boolean(actions?.length)}
          className={clsx(className, 'TextInput-wrapper', classes.InputGroup)}
          onClick={event => {
            if (!isOtherControlClick(event.target, event.currentTarget, inputRef.current)) {
              focusInputOnClick(event.target, inputRef.current)
            }
          }}
          renderWrapper={baseProps => (
            <RenderPart
              {...mergeProps({...baseProps, 'data-composed': true}, props)}
              ref={ref}
              partOptions={{
                name: 'TextInput.InputGroup',
                as: Component,
                render,
                state,
                // The loading text also wraps children that a render element supplies.
                renderChildren: content => (
                  <>
                    {loadingSide && <VisuallyHidden id={loadingId}>{options.loaderText ?? 'Loading'}</VisuallyHidden>}
                    {content}
                  </>
                ),
              }}
            >
              {children}
            </RenderPart>
          )}
        />
      </TextInputGroupContext.Provider>
    )
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
