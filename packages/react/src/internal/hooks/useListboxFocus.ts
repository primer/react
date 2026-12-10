import type React from 'react'
import {useRef} from 'react'
import {focusZone, FocusKeys, scrollIntoView, type FocusZoneController} from '@primer/behaviors'
import useLayoutEffect from '../../utils/useIsomorphicLayoutEffect'

interface ListboxFocusOptions {
  container: HTMLElement | null
  input: HTMLInputElement | null
  controllerRef: React.RefObject<HTMLElement | null>
}

export function isListboxInputAvailable(input: HTMLInputElement | null): input is HTMLInputElement {
  return Boolean(input && !input.disabled && !input.closest('[hidden], [inert]'))
}

function isOption(element: HTMLElement, container: HTMLElement) {
  return (
    element.getAttribute('role') === 'option' &&
    element.getAttribute('aria-disabled') !== 'true' &&
    element.closest('[role="listbox"]') === container &&
    !element.closest('[hidden], [inert]')
  )
}

export function useListboxFocus({container, input, controllerRef}: ListboxFocusOptions) {
  const zoneRef = useRef<FocusZoneController>()
  const hadFocus = useRef(false)

  useLayoutEffect(() => {
    if (!container) return
    const document = container.ownerDocument
    const originalTabIndex = container.getAttribute('tabindex')
    const synchronizeController = () => {
      const controller = isListboxInputAvailable(input) ? input : container
      if (zoneRef.current && controllerRef.current === controller) return
      zoneRef.current?.abort()
      controllerRef.current = controller
      container.setAttribute('tabindex', controller === container ? '0' : '-1')
      zoneRef.current = focusZone(container, {
        activeDescendantControl: controller,
        bindKeys: FocusKeys.ArrowVertical | FocusKeys.HomeAndEnd | FocusKeys.PageUpDown,
        focusOutBehavior: 'wrap',
        preventScroll: true,
        keyboardEventHandling: 'manual',
        observedAttributes: ['aria-disabled', 'inert'],
        focusableElementFilter: element => isOption(element, container),
        onActiveDescendantChanged: (option, _previous, directlyActivated) => {
          if (option && directlyActivated) {
            scrollIntoView(option, container, {startMargin: 0, endMargin: 8})
          }
        },
      })
      if (hadFocus.current) controller.focus({preventScroll: true})
    }
    const onFocus = () => {
      hadFocus.current = document.activeElement === controllerRef.current
    }
    const onBlur = (event: FocusEvent) => {
      if (event.target !== controllerRef.current) return
      if (event.relatedTarget) {
        hadFocus.current = event.relatedTarget === controllerRef.current
      } else {
        const previous = controllerRef.current
        queueMicrotask(() => {
          if (
            previous?.isConnected &&
            previous === controllerRef.current &&
            (previous === container || isListboxInputAvailable(input)) &&
            document.activeElement !== previous
          ) {
            hadFocus.current = false
          }
        })
      }
    }
    const observer = new MutationObserver(synchronizeController)
    for (let element: HTMLElement | null = input; element; element = element.parentElement) {
      observer.observe(element, {attributes: true, attributeFilter: ['disabled', 'hidden', 'inert']})
    }
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', onBlur)
    synchronizeController()
    hadFocus.current = document.activeElement === controllerRef.current

    return () => {
      observer.disconnect()
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
      zoneRef.current?.abort()
      zoneRef.current = undefined
      controllerRef.current = null
      if (originalTabIndex === null) container.removeAttribute('tabindex')
      else container.setAttribute('tabindex', originalTabIndex)
    }
  }, [container, input, controllerRef])

  return (event: React.KeyboardEvent<HTMLElement>) => {
    const controller = controllerRef.current
    if (
      !container ||
      !controller ||
      event.target !== controller ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing
    ) {
      return
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Enter' || (event.key === ' ' && controller === container)) {
      event.preventDefault()
      const id = controller.getAttribute('aria-activedescendant')
      const option = id ? container.ownerDocument.getElementById(id) : null
      if (!event.repeat && option && isOption(option, container)) {
        option.dispatchEvent(new KeyboardEvent(event.type, event.nativeEvent))
      }
      return
    }
    zoneRef.current?.handleKeyDown(event.nativeEvent)
  }
}
