import type React from 'react'
import {useEffect, useRef, type ElementRef, type ForwardedRef} from 'react'
import {useEffectOnce} from '../internal/hooks/useEffectOnce'
import {useAnnounce} from '../internal/hooks/useAnnounce'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'

export type AnnounceProps<As extends React.ElementType> = PolymorphicProps<
  As,
  'div',
  {
    /**
     * Specify if the content of the element should be announced when this
     * component is rendered and is not hidden
     * @default false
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

function AnnounceComponent<As extends React.ElementType = 'div'>(
  props: AnnounceProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  forwardedRef: ForwardedRef<any>,
) {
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
  const mergedRef = useMergedRefs(ref, forwardedRef)
  const {announce} = useAnnounce(ref, {
    delayMs,
    hidden,
    politeness,
  })

  // Announce the initial message, this is wrapped in `useEffectOnce` so that it
  // does not announce twice in StrictMode
  useEffectOnce(() => {
    if (announceOnShow) {
      announce()
    }
  })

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

  return (
    <BaseComponent {...rest} ref={mergedRef}>
      {children}
    </BaseComponent>
  )
}

/**
 * `Announce` is a component that will announce the text content of the
 * `children` passed in to screen readers using the given politeness level. It
 * will also announce any changes to the text content of `children`
 */
export const Announce = fixedForwardRef(AnnounceComponent)
