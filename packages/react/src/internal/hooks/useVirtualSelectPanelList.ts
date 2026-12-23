import React from 'react'
import type {SelectPanelVirtualization, SelectPanelVirtualState} from '../../SelectPanel/SelectPanelList.types'
import type {SelectPanelValue} from '../../SelectPanel/useSelectPanel'
import {invariant} from '../../utils/invariant'
import useLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {isListboxInputAvailable} from './useListboxFocus'

function valueKey(value: SelectPanelValue) {
  return `${typeof value}:${Object.is(value, -0) ? '-0' : value}`
}

interface Options extends SelectPanelVirtualization {
  container: HTMLUListElement | null
  input: HTMLInputElement | null
  activeDescendant: boolean
  open: boolean
}

// Each mounted List owns a controller. Neither requests nor registered rows survive a tab/list replacement.
function createController(publish: (state: SelectPanelVirtualState) => void) {
  let options: Options | undefined
  let active: SelectPanelValue | undefined
  let pending: {value: SelectPanelValue; activate: boolean} | undefined
  let restoreFocus = false
  let dispatching = false
  let attached = false
  const rows = new Map<string, HTMLLIElement>()
  let indexes = new Map<string, number>()

  const emit = () => publish({activeValue: active, pendingValue: pending?.value})
  const indexOf = (value: SelectPanelValue | undefined) =>
    value === undefined ? -1 : (indexes.get(valueKey(value)) ?? -1)
  const enabled = (value: SelectPanelValue | undefined) => {
    const index = indexOf(value)
    return index >= 0 && !options?.items[index].disabled
  }
  const mounted = (value: SelectPanelValue | undefined) => {
    const row = value === undefined ? undefined : rows.get(valueKey(value))
    return row?.isConnected &&
      row.closest('[role="listbox"]') === options?.container &&
      !row.closest('[hidden], [inert]') &&
      row.getAttribute('aria-disabled') !== 'true'
      ? row
      : undefined
  }
  const controllerInput = () => (isListboxInputAvailable(options?.input ?? null) ? options?.input : null)
  const ownsFocus = () => {
    const focused = options?.container?.ownerDocument.activeElement
    return Boolean(
      focused &&
        (focused === controllerInput() ||
          [...rows.values()].some(row => row === focused) ||
          (restoreFocus && focused === options?.container?.ownerDocument.body)),
    )
  }
  const available = () =>
    attached && options?.open && options.container?.isConnected && !options.container.closest('[hidden], [inert]')
  const clearDescendant = () => {
    const input = options?.input
    // Do not remove another collection's relationship.
    if ([...rows.values()].some(row => row.id === input?.getAttribute('aria-activedescendant'))) {
      input?.removeAttribute('aria-activedescendant')
    }
    for (const row of rows.values()) row.removeAttribute('data-is-active-descendant')
  }
  const synchronize = () => {
    clearDescendant()
    const row = enabled(active) ? mounted(active) : undefined
    const input = controllerInput()
    for (const element of rows.values()) {
      element.tabIndex = (!options?.activeDescendant || !input) && element === row ? 0 : -1
    }
    if (available() && options?.activeDescendant && input && input === input.ownerDocument.activeElement && row) {
      input.setAttribute('aria-activedescendant', row.id)
      row.setAttribute('data-is-active-descendant', 'activated-directly')
    }
  }
  const cancel = () => {
    restoreFocus = false
    if (pending) {
      pending = undefined
      emit()
    }
    synchronize()
  }
  const activate = (row: HTMLLIElement, event?: KeyboardEvent) => {
    dispatching = true
    row.dispatchEvent(new KeyboardEvent('keydown', event ?? {key: 'Enter', bubbles: true, cancelable: true}))
    dispatching = false
  }
  const complete = () => {
    if (!pending || !available() || !ownsFocus()) return
    const request = pending
    if (!enabled(request.value)) {
      cancel()
      return
    }
    const row = mounted(request.value)
    if (!row) return
    pending = undefined
    active = request.value
    emit()
    if (!options?.activeDescendant || !controllerInput()) row.focus({preventScroll: true})
    restoreFocus = false
    synchronize()
    if (request.activate && available() && ownsFocus() && enabled(request.value)) activate(row)
  }
  const request = (value: SelectPanelValue) => {
    if (!enabled(value) || !available() || !ownsFocus()) return
    pending = {value, activate: false}
    emit()
    options?.onRequestVisible({value})
    complete()
  }
  const findEnabled = (start: number, direction: 1 | -1, wrap = false) => {
    const items = options?.items ?? []
    for (let step = 0; step < items.length; step++) {
      const index = wrap
        ? (((start + step * direction) % items.length) + items.length) % items.length
        : start + step * direction
      if (index < 0 || index >= items.length) break
      if (!items[index].disabled) return items[index].value
    }
  }
  const reconcile = () => {
    if (!available()) {
      cancel()
      return
    }
    if (pending && !enabled(pending.value)) {
      pending = undefined
      emit()
    }
    if (!enabled(active)) {
      const activeRow = active === undefined ? undefined : rows.get(valueKey(active))
      const shouldRepair =
        ownsFocus() &&
        (options?.activeDescendant || restoreFocus || activeRow === options?.container?.ownerDocument.activeElement)
      active = findEnabled(0, 1)
      emit()
      clearDescendant()
      if (shouldRepair && !pending && active !== undefined) request(active)
      else if (shouldRepair && active === undefined) {
        restoreFocus = false
        controllerInput()?.focus()
      }
    }
    complete()
    synchronize()
  }
  const onFocus = (event: FocusEvent) => {
    if (!ownsFocus()) {
      cancel()
      return
    }
    const entry = [...rows.entries()].find(([, row]) => row === event.target)
    if (entry && options) {
      const index = indexes.get(entry[0])
      if (index !== undefined && !options.items[index].disabled) {
        active = options.items[index].value
        if (pending && !Object.is(pending.value, active)) pending = undefined
        emit()
      }
    }
    reconcile()
  }
  const onBlur = () => {
    // Ref cleanup marks removal of a focused row before the browser blurs it.
    if (!restoreFocus) cancel()
    clearDescendant()
  }
  const onPointer = (event: MouseEvent) => {
    if (!available() || !(event.target instanceof Element)) return
    if (event.type === 'mousemove' && (!options?.activeDescendant || !ownsFocus())) return
    const row = event.target.closest<HTMLLIElement>('[role="option"]')
    const entry = [...rows.entries()].find(([, element]) => element === row)
    const index = entry && indexes.get(entry[0])
    if (index === undefined || !options || options.items[index].disabled) return
    active = options.items[index].value
    pending = undefined
    emit()
    synchronize()
  }

  return {
    update(next: Options) {
      options = next
      indexes = new Map()
      for (const [index, item] of next.items.entries()) {
        const key = valueKey(item.value)
        invariant(!indexes.has(key), 'Virtualized SelectPanel items must have unique values.')
        indexes.set(key, index)
      }
      reconcile()
    },
    attach() {
      attached = true
      const document = options?.container?.ownerDocument
      const container = options?.container
      document?.addEventListener('focusin', onFocus, true)
      document?.addEventListener('blur', onBlur, true)
      container?.addEventListener('mousedown', onPointer)
      container?.addEventListener('mousemove', onPointer)
      const observer = new MutationObserver(reconcile)
      if (options?.container) {
        observer.observe(options.container, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['aria-disabled', 'hidden', 'inert'],
        })
      }
      reconcile()
      return () => {
        attached = false
        document?.removeEventListener('focusin', onFocus, true)
        document?.removeEventListener('blur', onBlur, true)
        container?.removeEventListener('mousedown', onPointer)
        container?.removeEventListener('mousemove', onPointer)
        observer.disconnect()
        clearDescendant()
        pending = undefined
        restoreFocus = false
      }
    },
    register(value: SelectPanelValue, row: HTMLLIElement | null) {
      const key = valueKey(value)
      const previous = rows.get(key)
      if (previous && !row) {
        if (options?.input?.getAttribute('aria-activedescendant') === previous.id) {
          options.input.removeAttribute('aria-activedescendant')
        }
        if (previous === previous.ownerDocument.activeElement) restoreFocus = true
        rows.delete(key)
      } else if (row) {
        rows.set(key, row)
        // A replaced callback ref can detach and reattach a row without removing or blurring it.
        if (row === row.ownerDocument.activeElement) restoreFocus = false
      }
      // Registration precedes layout effects: use the latest committed data, never the previous render's filter.
      queueMicrotask(() => {
        if (attached) reconcile()
      })
    },
    onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
      if (dispatching || event.defaultPrevented || event.nativeEvent.isComposing || !available() || !ownsFocus()) {
        return
      }
      const fromInput = event.target === controllerInput()
      const fromRow = [...rows.values()].some(row => row === event.target)
      if (!fromInput && !fromRow) return
      if ((event.key === 'Enter' && (pending || fromInput)) || (event.key === ' ' && pending && fromRow)) {
        event.preventDefault()
        event.stopPropagation()
        if (event.repeat) return
        if (pending) pending.activate = true
        else {
          const row = mounted(active)
          if (row) activate(row, event.nativeEvent)
        }
        return
      }
      if (
        fromInput &&
        event.key.toLowerCase() === 'u' &&
        event.shiftKey &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey
      ) {
        const row = mounted(active)
        if (!pending && row) {
          event.preventDefault()
          activate(row, event.nativeEvent)
        }
        return
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const current = pending?.value ?? active
      const index = indexOf(current)
      let next: SelectPanelValue | undefined
      switch (event.key) {
        case 'ArrowDown':
          next = findEnabled(fromInput && !options?.activeDescendant ? 0 : index + 1, 1, true)
          break
        case 'ArrowUp':
          next = findEnabled(index < 0 ? (options?.items.length ?? 0) - 1 : index - 1, -1, true)
          break
        case 'Home':
          next = findEnabled(0, 1)
          break
        case 'End':
          next = findEnabled((options?.items.length ?? 0) - 1, -1)
          break
        case 'PageDown':
        case 'PageUp': {
          const direction = event.key === 'PageDown' ? 1 : -1
          const page =
            current === undefined
              ? undefined
              : options?.getPageValue({
                  value: current,
                  direction: direction === 1 ? 'next' : 'previous',
                })
          invariant(
            page === undefined || indexOf(page) >= 0,
            'getPageValue must return a value in the filtered collection.',
          )
          next =
            findEnabled(indexOf(page), direction) ??
            findEnabled(direction === 1 ? (options?.items.length ?? 0) - 1 : 0, direction === 1 ? -1 : 1)
          break
        }
        default:
          return
      }
      event.preventDefault()
      if (next !== undefined) request(next)
    },
  }
}

export const VirtualSelectPanelContext = React.createContext<{
  items: readonly {value: SelectPanelValue; disabled?: boolean}[]
  register: (value: SelectPanelValue, row: HTMLLIElement | null) => void
} | null>(null)

export function useVirtualSelectPanelList(options: Options) {
  const [state, setState] = React.useState<SelectPanelVirtualState>({activeValue: undefined, pendingValue: undefined})
  const [controller] = React.useState(() =>
    createController(next =>
      setState(previous =>
        Object.is(previous.activeValue, next.activeValue) && Object.is(previous.pendingValue, next.pendingValue)
          ? previous
          : next,
      ),
    ),
  )
  useLayoutEffect(() => controller.update(options))
  useLayoutEffect(() => controller.attach(), [controller, options.container, options.input])
  return {state, register: controller.register, onKeyDown: controller.onKeyDown}
}
