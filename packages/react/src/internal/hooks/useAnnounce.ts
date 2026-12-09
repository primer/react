import {useCallback, useEffect, useRef, type RefObject} from 'react'
import {useEffectCallback} from './useEffectCallback'
import {isVisible} from '../utils/isVisible'
import {announce as liveRegionAnnounce, announceFromElement} from '../liveRegion'

export interface UseAnnounceOptions {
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

export interface AnnounceController {
  /**
   * Announce the provided message, or the element's accessible text content
   * when omitted.
   */
  announce: (message?: string) => void
  /**
   * Cancel any pending announcement and clear the deduplication cache.
   */
  cancel: () => void
}

function getTextContent(element: HTMLElement): string {
  const value = element.hasAttribute('aria-label') ? element.getAttribute('aria-label') : element.textContent
  return value?.trim() ?? ''
}

export function useAnnounce(ref: RefObject<HTMLElement | null>, options: UseAnnounceOptions = {}): AnnounceController {
  const {hidden = false, delayMs, politeness = 'polite'} = options
  // Tracked in a ref rather than state because it is only used to dedupe
  // announcements and is never rendered. Using state here would trigger a React
  // commit on every content change.
  const previousAnnouncementText = useRef<string | null>(null)
  const savedAnnouncement = useRef<ReturnType<typeof liveRegionAnnounce> | null>(null)

  const cancelPendingAnnouncement = useCallback(() => {
    if (savedAnnouncement.current !== null) {
      savedAnnouncement.current.cancel()
      savedAnnouncement.current = null
    }
  }, [])

  const cancel = useCallback(() => {
    cancelPendingAnnouncement()
    previousAnnouncementText.current = null
  }, [cancelPendingAnnouncement])

  const announce = useEffectCallback((message?: string) => {
    const {current: element} = ref
    if (!element || hidden) {
      cancel()
      return
    }

    // PERFORMANCE: Check text content before reading innerText or calling
    // getComputedStyle when there's nothing to announce. Both can trigger
    // synchronous layout work on large DOM trees (e.g. TreeView with 14K+ nodes).
    const textContent = message === undefined ? getTextContent(element) : message.trim()
    if (!textContent) {
      return
    }

    if (textContent === previousAnnouncementText.current) {
      return
    }

    if (!isVisible(element)) {
      cancel()
      return
    }

    cancelPendingAnnouncement()
    const announceOptions =
      politeness === 'assertive'
        ? {
            politeness,
          }
        : {
            politeness,
            delayMs,
          }

    const announcement =
      message === undefined
        ? announceFromElement(element, announceOptions)
        : liveRegionAnnounce(textContent, announceOptions)
    if (announcement === null) {
      return
    }

    savedAnnouncement.current = announcement
    previousAnnouncementText.current = textContent
  })

  useEffect(() => cancelPendingAnnouncement, [cancelPendingAnnouncement])

  return {announce, cancel}
}
