import type React from 'react'
import {type ElementType, type ForwardedRef} from 'react'
import {Announce} from './Announce'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'

export type AriaStatusProps<As extends ElementType = 'div'> = PolymorphicProps<
  As,
  'div',
  {
    /**
     * Specify if the content of the element should be announced when this component is rendered and is not hidden
     * @default false
     */
    announceOnShow?: boolean

    /**
     * Specify if the element is hidden
     * @default false
     */
    hidden?: boolean

    /**
     * Provide a delay in milliseconds before the announcement is made
     */
    delayMs?: number
  }
>

function AriaStatusComponent<As extends ElementType = 'div'>(
  props: AriaStatusProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref: ForwardedRef<any>,
) {
  return <Announce {...props} ref={ref} announceOnShow={props.announceOnShow ?? false} politeness="polite" />
}

export const AriaStatus = fixedForwardRef(AriaStatusComponent)
