import type React from 'react'
import {clsx} from 'clsx'
import {AlertFillIcon} from '@primer/octicons-react'
import VisuallyHidden from '../../_VisuallyHidden'
import visuallyHiddenClasses from '../../_VisuallyHidden.module.css'
import {AriaStatus} from '../../live-region'
import Text from '../../Text'
import classes from '../../TextInput/TextInput.module.css'
import {SCREEN_READER_DELAY, type CharacterCountState} from '../../utils/character-counter'

type CounterValueProps = {id: string; className: string; children: React.ReactNode}

export function TextInputCounter({
  limit,
  counter,
  id,
  messageId,
  renderValue,
}: {
  limit: number
  counter: CharacterCountState | undefined
  id: string
  messageId: string
  renderValue?: (props: CounterValueProps) => React.ReactNode
}) {
  const className = clsx(classes.CharacterCounter, counter?.isOverLimit && classes['CharacterCounter--error'])
  const children = [Boolean(counter?.isOverLimit) && <AlertFillIcon key="over-limit" size={16} />, counter?.message]

  return (
    <>
      <AriaStatus
        announceOnShow={false}
        delayMs={SCREEN_READER_DELAY}
        className={visuallyHiddenClasses.InternalVisuallyHidden}
      >
        {counter?.message}
      </AriaStatus>
      <VisuallyHidden id={messageId}>
        You can enter up to {limit} {limit === 1 ? 'character' : 'characters'}
      </VisuallyHidden>
      {renderValue ? (
        renderValue({id, className, children})
      ) : (
        <Text aria-hidden="true" id={id} size="small" className={className} data-component="TextInput.CharacterCounter">
          {children}
        </Text>
      )}
    </>
  )
}
