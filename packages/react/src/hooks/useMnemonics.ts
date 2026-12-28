import React from 'react'
import {iterateFocusableElements} from '@primer/behaviors/utils'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'

/*
 * A mnemonic indicates to the user which key to press (single)
 * to activate a command or navigate to a component
 * typically appearing in a menu title, menu item, or the text of a button.
 */

export const useMnemonics = (open: boolean, providedRef?: React.RefObject<HTMLElement | null>) => {
  const containerRef = useProvidedRefOrCreate(providedRef)

  React.useEffect(
    function addAriaKeyshortcuts() {
      if (!open || !containerRef.current) return
      const container = containerRef.current
      const generatedShortcuts = new Map<HTMLElement, string>()

      const updateShortcuts = () => {
        const focusableItems = [...iterateFocusableElements(container)]
        const focusableSet = new Set(focusableItems)

        for (const item of generatedShortcuts.keys()) {
          if (!focusableSet.has(item)) {
            if (item.getAttribute('aria-keyshortcuts') === generatedShortcuts.get(item)) {
              item.removeAttribute('aria-keyshortcuts')
            }
            generatedShortcuts.delete(item)
          }
        }

        for (const item of focusableItems) {
          const currentShortcut = item.getAttribute('aria-keyshortcuts')
          const generatedShortcut = generatedShortcuts.get(item)
          if (currentShortcut && currentShortcut !== generatedShortcut) {
            generatedShortcuts.delete(item)
            continue
          }

          const firstLetter = item.textContent.toLowerCase()[0]
          if (firstLetter) {
            if (currentShortcut !== firstLetter) item.setAttribute('aria-keyshortcuts', firstLetter)
            generatedShortcuts.set(item, firstLetter)
          } else if (generatedShortcut) {
            item.removeAttribute('aria-keyshortcuts')
            generatedShortcuts.delete(item)
          }
        }
      }

      updateShortcuts()
      const markExternalShortcuts = (mutations: MutationRecord[]) => {
        for (const mutation of mutations) {
          if (mutation.type === 'attributes' && mutation.attributeName === 'aria-keyshortcuts') {
            generatedShortcuts.delete(mutation.target as HTMLElement)
          }
        }
      }

      const observer = new MutationObserver(mutations => {
        markExternalShortcuts(mutations)
        updateShortcuts()
        // Ignore the attribute mutations made by updateShortcuts itself.
        observer.takeRecords()
      })
      observer.observe(container, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'aria-keyshortcuts',
          'disabled',
          'hidden',
          'tabindex',
          'href',
          'inert',
          'contenteditable',
          'class',
          'style',
        ],
      })
      return () => {
        markExternalShortcuts(observer.takeRecords())
        observer.disconnect()
        for (const item of generatedShortcuts.keys()) {
          if (item.getAttribute('aria-keyshortcuts') === generatedShortcuts.get(item)) {
            item.removeAttribute('aria-keyshortcuts')
          }
        }
      }
    },
    [open, containerRef],
  )

  React.useEffect(
    function handleKeyDown() {
      if (!open || !containerRef.current) return
      const container = containerRef.current

      const handler = (event: KeyboardEvent) => {
        // skip if a TextInput has focus
        const activeElement = document.activeElement as HTMLElement
        if (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA') return

        // skip if used with modifier to preserve shortcuts like ⌘ + F
        const hasModifier = event.ctrlKey || event.altKey || event.metaKey
        if (hasModifier) return

        // skip if it's not a alphabet key
        if (!isAlphabetKey(event)) return

        // if this is a typeahead event, don't propagate outside of menu
        event.stopPropagation()

        const query = event.key.toLowerCase()

        let elementToFocus: HTMLElement | undefined

        const focusableItems = [...iterateFocusableElements(container)]

        const itemsMatchingKey = focusableItems.filter(item => {
          const keyshortcuts = item
            .getAttribute('aria-keyshortcuts')
            ?.split(' ')
            .map(shortcut => shortcut.toLowerCase())
          return keyshortcuts && keyshortcuts.includes(query)
        })

        const currentActiveIndex = itemsMatchingKey.indexOf(activeElement)

        // If the last element is already selected, cycle through the list
        if (currentActiveIndex === itemsMatchingKey.length - 1) {
          elementToFocus = itemsMatchingKey[0]
        } else {
          elementToFocus = itemsMatchingKey.find((item, index) => {
            return index > currentActiveIndex
          })
        }
        elementToFocus?.focus()
      }

      container.addEventListener('keydown', handler)
      return () => container.removeEventListener('keydown', handler)
    },
    [open, containerRef],
  )

  return {containerRef}
}

export const isAlphabetKey = (event: KeyboardEvent) => {
  return event.key.length === 1 && /[a-z\d]/i.test(event.key)
}
