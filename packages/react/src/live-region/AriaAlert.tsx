import type React from 'react'
import {type ElementType, type ForwardedRef} from 'react'
import {Announce} from './Announce'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'

export type AriaAlertProps<As extends ElementType = 'div'> = PolymorphicProps<
  As,
  'div',
  {
    /**
     * Specify if the content of the element should be announced when this component is rendered and is not hidden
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

function AriaAlertComponent<As extends ElementType = 'div'>(
  props: AriaAlertProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref: ForwardedRef<any>,
) {
  return <Announce {...props} ref={ref} announceOnShow={props.announceOnShow ?? true} politeness="assertive" />
}

export const AriaAlert = fixedForwardRef(AriaAlertComponent)
