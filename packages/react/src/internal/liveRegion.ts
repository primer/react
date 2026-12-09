import {
  LiveRegionElement,
  announce as announceMessage,
  announceFromElement as announceElement,
} from '@primer/live-region-element'

type AnnounceOptions = Parameters<typeof announceMessage>[1]
type Announcement = ReturnType<typeof announceMessage>

function getLiveRegion(from?: HTMLElement): LiveRegionElement | null {
  if (typeof document === 'undefined') {
    return null
  }

  if (from && !from.closest('dialog:not([open])')) {
    const dialog = from.closest('dialog')
    let current: HTMLElement | null = from
    while ((current = current.parentElement)) {
      if (dialog && !dialog.contains(current)) {
        break
      }

      for (const child of current.childNodes) {
        if (child instanceof LiveRegionElement) {
          return child
        }
      }
    }
  }

  const dialog = from?.closest('dialog')
  const container = dialog?.open ? dialog : document.body

  return (
    (Array.from(container.querySelectorAll('live-region')).find(element => !element.closest('dialog:not([open])')) as
      | LiveRegionElement
      | undefined) ?? null
  )
}

function createEmptyAnnouncement(): Announcement {
  return Object.assign(Promise.resolve(), {cancel: () => {}})
}

function getLiveRegionProbe(): LiveRegionElement | null {
  if (typeof document === 'undefined') {
    return null
  }

  return document.createElement('live-region') as LiveRegionElement
}

export function getElementText(element: HTMLElement): string {
  if (element.hasAttribute('aria-label')) {
    return element.getAttribute('aria-label') ?? ''
  }

  // eslint-disable-next-line github/no-innerText -- Match the package's rendered-text extraction behavior.
  return element.innerText || element.textContent || ''
}

export function announce(message: string, options?: AnnounceOptions): Announcement {
  const liveRegion = getLiveRegion(options?.from) ?? getLiveRegionProbe()
  if (!liveRegion || typeof liveRegion.announce !== 'function') {
    return createEmptyAnnouncement()
  }

  return announceMessage(message, options)
}

export function clearLiveRegion(from?: HTMLElement): void {
  const liveRegion = getLiveRegion(from)
  if (liveRegion && typeof liveRegion.clear === 'function') {
    liveRegion.clear()
  }
}

export function announceFromElement(element: HTMLElement, options?: AnnounceOptions): Announcement {
  const liveRegion = getLiveRegion(options?.from) ?? getLiveRegionProbe()
  if (!liveRegion) {
    return createEmptyAnnouncement()
  }

  if (typeof liveRegion.announceFromElement !== 'function') {
    if (typeof liveRegion.announce !== 'function') {
      return createEmptyAnnouncement()
    }

    const text = getElementText(element).trim()

    return text ? announce(text, options) : createEmptyAnnouncement()
  }

  return announceElement(element, options)
}
