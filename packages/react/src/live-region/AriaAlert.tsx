import type React from 'react'
import {type ElementType} from 'react'
import {Announce} from './Announce'
import type {PolymorphicProps} from '../utils/modern-polymorphic'

export type AriaAlertProps<As extends ElementType = 'div'> = PolymorphicProps<
  As,
  'div',
  {
    /**
     * Specify if the content should be announced when rendered or shown via the `hidden` prop
     * @default true
     */
    announceOnShow?: boolean

    /**
     * Specify if the element is hidden
     * @default false
     */
    hidden?: boolean
  }
>

export function AriaAlert<As extends ElementType = 'div'>(props: AriaAlertProps<As>) {
  return <Announce {...props} announceOnShow={props.announceOnShow ?? true} politeness="assertive" />
}
