import {iterateFocusableElements} from '@primer/behaviors/utils'
import type {FocusZoneSettings} from '@primer/behaviors'

export function getNextToolbarFocusable(
  filter?: (element: HTMLElement) => boolean,
): NonNullable<FocusZoneSettings['getNextFocusable']> {
  return (direction, from, event) => {
    const container = event.currentTarget
    if (
      !(container instanceof HTMLElement) ||
      getComputedStyle(container).direction !== 'rtl' ||
      (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
      (direction !== 'previous' && direction !== 'next')
    ) {
      return undefined
    }

    const elements = [...iterateFocusableElements(container)].filter(element => !filter || filter(element))
    const index = elements.findIndex(element => element === from)
    if (index === -1) return undefined

    const offset = direction === 'previous' ? 1 : -1
    return elements[(index + offset + elements.length) % elements.length]
  }
}
