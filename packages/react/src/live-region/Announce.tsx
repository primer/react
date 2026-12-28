import type React from 'react'
import {useEffect, useRef, type ElementRef} from 'react'
import {useEffectCallback} from '../internal/hooks/useEffectCallback'
import {useAnnounce} from '../internal/hooks/useAnnounce'
import type {PolymorphicProps} from '../utils/modern-polymorphic'

export type AnnounceProps<As extends React.ElementType> = PolymorphicProps<
  As,
  'div',
  {
    /**
     * Specify if the content of the element should be announced when this
     * component is rendered or becomes visible via the `hidden` prop
     * @default true
     */
    announceOnShow?: boolean

    /**
     * Specify if the element is hidden
     * @default false
     */
    hidden?: boolean

    /**
     * Provide a delay in milliseconds before the announcement is made. This will
     * only work with `polite` announcements
     */
    delayMs?: number

    /**
     * The politeness level to use for the announcement
     * @default 'polite'
     */
    politeness?: 'assertive' | 'polite'
  }
>

/**
 * `Announce` is a component that will announce the text content of the
 * `children` passed in to screen readers using the given politeness level. It
 * will also announce any changes to the text content of `children`
 */
export function Announce<As extends React.ElementType = 'div'>(props: AnnounceProps<As>) {
  const {
    as: BaseComponent = 'div',
    announceOnShow = true,
    children,
    delayMs,
    hidden = false,
    politeness = 'polite',
    ...rest
  } = props
  const ref = useRef<ElementRef<'div'>>(null)
  const {announce, cancel} = useAnnounce(ref, {
    delayMs,
    hidden,
    politeness,
  })

  const announceOnShowEffect = useEffectCallback(() => {
    if (announceOnShow) {
      announce()
    }
  })

  useEffect(() => {
    if (hidden) {
      cancel()
    } else {
      announceOnShowEffect()
    }
  }, [hidden, cancel, announceOnShowEffect])

  useEffect(() => {
    const {current: container} = ref
    if (container === null) {
      return
    }

    // When the text of the container changes, announce the new text
    const observer = new MutationObserver(() => {
      announce()
    })

    observer.observe(container, {
      subtree: true,
      childList: true,
      characterData: true,
    })

    return () => {
      observer.disconnect()
    }
  }, [announce])

  useEffect(() => cancel, [cancel])

  return (
    <BaseComponent {...rest} ref={ref}>
      {children}
    </BaseComponent>
  )
}
