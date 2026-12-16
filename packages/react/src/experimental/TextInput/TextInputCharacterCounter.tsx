import React from 'react'
import {clsx} from 'clsx'
import {TextInputCounter} from '../../internal/components/TextInputCounter'
import {RenderPart} from '../../internal/components/RenderPart'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import textClasses from '../../Text/Text.module.css'
import {useTextInputContext, type TextInputRenderProps, type TextInputState} from './TextInputContext'

export type TextInputCharacterCounterProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

export const TextInputCharacterCounter = React.forwardRef<HTMLSpanElement, TextInputCharacterCounterProps>(
  function TextInputCharacterCounter({as: Component = 'span', render, className, ...props}, ref) {
    const {options, state, counter, counterId, counterMessageId} = useTextInputContext()
    if (!options.characterLimit) return null
    return (
      <TextInputCounter
        limit={options.characterLimit}
        counter={counter}
        id={counterId}
        messageId={counterMessageId}
        renderValue={({id, className: counterClassName, children}) => (
          <RenderPart
            aria-hidden="true"
            id={id}
            data-size="small"
            {...props}
            className={clsx(counterClassName, className, textClasses.Text)}
            ref={ref}
            partOptions={{name: 'TextInput.CharacterCounter', as: Component, render, state}}
          >
            {children}
          </RenderPart>
        )}
      />
    )
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
