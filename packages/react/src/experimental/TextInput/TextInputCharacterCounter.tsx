import React from 'react'
import {clsx} from 'clsx'
import {AlertFillIcon} from '@primer/octicons-react'
import VisuallyHidden from '../../_VisuallyHidden'
import visuallyHiddenClasses from '../../_VisuallyHidden.module.css'
import {RenderPart} from '../../internal/components/RenderPart'
import type {PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {AriaStatus} from '../../live-region'
import textClasses from '../../Text/Text.module.css'
import counterClasses from '../../TextInput/TextInput.module.css'
import {SCREEN_READER_DELAY} from '../../utils/character-counter'
import {
  forwardTextInputPart,
  TextInputCounterContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'

export type TextInputCharacterCounterProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

export const TextInputCharacterCounter = forwardTextInputPart<'span'>(function TextInputCharacterCounter(
  {as: Component = 'span', render, className, ...props},
  ref,
) {
  'use memo'
  const {options, state} = useTextInputContext()
  const counter = React.useContext(TextInputCounterContext)
  const id = React.useId()
  const limit = options.characterLimit
  if (!limit || !counter) return null
  const {count} = counter
  return (
    <>
      <AriaStatus
        announceOnShow={false}
        delayMs={SCREEN_READER_DELAY}
        className={visuallyHiddenClasses.InternalVisuallyHidden}
      >
        {count.message}
      </AriaStatus>
      <VisuallyHidden id={counter.messageId}>
        You can enter up to {limit} {limit === 1 ? 'character' : 'characters'}
      </VisuallyHidden>
      <RenderPart
        aria-hidden="true"
        id={id}
        data-size="small"
        {...props}
        className={clsx(
          counterClasses.CharacterCounter,
          count.isOverLimit && counterClasses['CharacterCounter--error'],
          className,
          textClasses.Text,
        )}
        ref={ref}
        partOptions={{name: 'TextInput.CharacterCounter', as: Component, render, state}}
      >
        {count.isOverLimit && <AlertFillIcon size={16} />}
        {count.message}
      </RenderPart>
    </>
  )
})
