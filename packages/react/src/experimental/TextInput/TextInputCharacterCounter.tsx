import React from 'react'
import {clsx} from 'clsx'
import {AlertFillIcon} from '@primer/octicons-react'
import VisuallyHidden from '../../_VisuallyHidden'
import visuallyHiddenClasses from '../../_VisuallyHidden.module.css'
import {RenderPart} from '../../internal/components/RenderPart'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {AriaStatus} from '../../live-region'
import textClasses from '../../Text/Text.module.css'
import counterClasses from '../../TextInput/TextInput.module.css'
import {SCREEN_READER_DELAY} from '../../utils/character-counter'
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
    const limit = options.characterLimit
    if (!limit) return null
    return (
      <>
        <AriaStatus
          announceOnShow={false}
          delayMs={SCREEN_READER_DELAY}
          className={visuallyHiddenClasses.InternalVisuallyHidden}
        >
          {counter?.message}
        </AriaStatus>
        <VisuallyHidden id={counterMessageId}>
          You can enter up to {limit} {limit === 1 ? 'character' : 'characters'}
        </VisuallyHidden>
        <RenderPart
          aria-hidden="true"
          id={counterId}
          data-size="small"
          {...props}
          className={clsx(
            counterClasses.CharacterCounter,
            counter?.isOverLimit && counterClasses['CharacterCounter--error'],
            className,
            textClasses.Text,
          )}
          ref={ref}
          partOptions={{name: 'TextInput.CharacterCounter', as: Component, render, state}}
        >
          {counter?.isOverLimit && <AlertFillIcon size={16} />}
          {counter?.message}
        </RenderPart>
      </>
    )
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
