import {
  LiveRegionElement,
  announce as announceMessage,
  announceFromElement as announceElement,
} from '@primer/live-region-element'

type AnnounceOptions = Parameters<typeof announceMessage>[1]
type Announcement = ReturnType<typeof announceMessage>

async function waitForAnnouncement(value: unknown): Promise<void> {
  await value
}

function normalizeAnnouncement(value: unknown): Announcement {
  const cancel =
    typeof value === 'function'
      ? value
      : typeof value === 'object' && value !== null
        ? Reflect.get(value, 'cancel')
        : null
  const cancelThisArg = typeof value === 'object' && value !== null ? value : undefined

  return Object.assign(waitForAnnouncement(value), {
    cancel: () => {
      if (typeof cancel === 'function') {
        Reflect.apply(cancel, cancelThisArg, [])
      }
    },
  })
}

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

export function announce(message: string, options?: AnnounceOptions): Announcement | null {
  const liveRegion = getLiveRegion(options?.from) ?? getLiveRegionProbe()
  if (!liveRegion || typeof liveRegion.announce !== 'function') {
    return null
  }

  return normalizeAnnouncement(announceMessage(message, options))
}

export function clearLiveRegion(from?: HTMLElement): void {
  const liveRegion = getLiveRegion(from)
  if (liveRegion && typeof liveRegion.clear === 'function') {
    liveRegion.clear()
  }
}

export function announceFromElement(element: HTMLElement, options?: AnnounceOptions): Announcement | null {
  const liveRegion = getLiveRegion(options?.from) ?? getLiveRegionProbe()
  if (!liveRegion) {
    return null
  }

  if (typeof liveRegion.announceFromElement !== 'function') {
    if (typeof liveRegion.announce !== 'function') {
      return null
    }

    const text = getElementText(element).trim()

    return text ? announce(text, options) : null
  }

  return normalizeAnnouncement(announceElement(element, options))
}
