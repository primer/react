import {useEffect, useMemo, useRef, useState} from 'react'
import type {PointerEvent} from 'react'

type WarmState = {
  lastShown: HTMLElement
  until: number
}

const warmStateByDocument = new WeakMap<Document, WarmState>()
const cooldownMs = 300
const corridorPadding = 4

function getPointerCorridor(exit: PointerEvent, target: DOMRect) {
  const source = exit.currentTarget.getBoundingClientRect()
  const x = Math.max(source.left, Math.min(exit.clientX, source.right))
  const y = Math.max(source.top, Math.min(exit.clientY, source.bottom))
  const nearestX = Math.max(target.left, Math.min(x, target.right))
  const nearestY = Math.max(target.top, Math.min(y, target.bottom))
  const horizontal = Math.abs(nearestX - x) > Math.abs(nearestY - y)
  const start = horizontal ? x : y
  const end = horizontal ? nearestX : nearestY
  const origin = horizontal ? y : x
  const min = horizontal ? target.top : target.left
  const max = horizontal ? target.bottom : target.right

  return (event: {clientX: number; clientY: number}) => {
    const along = horizontal ? event.clientX : event.clientY
    const across = horizontal ? event.clientY : event.clientX
    const progress = (along - start) / (end - start)
    // Widen from the pointer's exit point toward the nearest edge of the destination.
    return (
      progress >= 0 &&
      progress <= 1 &&
      across >= origin + (min - origin) * progress - corridorPadding &&
      across <= origin + (max - origin) * progress + corridorPadding
    )
  }
}

function hidePopover(popover: HTMLElement) {
  if (typeof popover.hidePopover === 'function' && popover.matches(':popover-open')) {
    popover.hidePopover()
    if (warmStateByDocument.get(popover.ownerDocument)?.lastShown === popover) {
      warmStateByDocument.set(popover.ownerDocument, {lastShown: popover, until: Date.now() + cooldownMs})
    }
  }
}

function useTooltip(delayMs: number) {
  const [popover, setPopover] = useState<HTMLElement | null>(null)
  const focused = useRef(false)
  const hovered = useRef(false)
  const triggerElement = useRef<Element | null>(null)
  const stopTracking = useRef<(() => void) | undefined>(undefined)
  const showTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const tabEvent = useRef<KeyboardEvent | undefined>(undefined)

  useEffect(() => {
    if (!popover) {
      return
    }
    const {ownerDocument} = popover
    let tabTimeout: ReturnType<typeof setTimeout> | undefined

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Tab' && event.isTrusted) {
        tabEvent.current = event
        clearTimeout(tabTimeout)
        // The focus event from Tab occurs before the next task.
        tabTimeout = setTimeout(() => {
          tabEvent.current = undefined
        }, 0)
      }
      if (event.key === 'Escape') {
        stopTracking.current?.()
        clearTimeout(showTimeout.current)
        showTimeout.current = undefined
        if (!event.defaultPrevented && popover?.matches(':popover-open')) {
          event.preventDefault()
          hidePopover(popover)
        }
      }
    }

    ownerDocument.addEventListener('keydown', onKeyDown, true)
    return () => {
      ownerDocument.removeEventListener('keydown', onKeyDown, true)
      clearTimeout(tabTimeout)
      tabEvent.current = undefined
      stopTracking.current?.()
      clearTimeout(showTimeout.current)
      showTimeout.current = undefined
      if (warmStateByDocument.get(ownerDocument)?.lastShown === popover) {
        warmStateByDocument.delete(ownerDocument)
      }
    }
  }, [popover])

  return useMemo(() => {
    function show(delay: number) {
      if (!popover?.showPopover || popover.matches(':popover-open')) {
        return
      }
      const tooltip = popover
      const {ownerDocument} = tooltip

      function open() {
        showTimeout.current = undefined
        if (!tooltip.isConnected) {
          return
        }
        const previous = warmStateByDocument.get(ownerDocument)?.lastShown
        if (previous && previous !== tooltip) {
          hidePopover(previous)
        }
        tooltip.showPopover()
        warmStateByDocument.set(ownerDocument, {lastShown: tooltip, until: 0})
      }

      const warm = warmStateByDocument.get(ownerDocument)
      if (delay <= 0 || (warm && (warm.lastShown.matches(':popover-open') || warm.until > Date.now()))) {
        cancelShow()
        open()
      } else if (showTimeout.current === undefined) {
        showTimeout.current = setTimeout(open, delay)
      }
    }

    function cancelShow() {
      clearTimeout(showTimeout.current)
      showTimeout.current = undefined
    }

    function hide() {
      stopTracking.current?.()
      cancelShow()
      if (popover) {
        hidePopover(popover)
      }
    }

    function onPointerEnter(event: PointerEvent) {
      if (event.pointerType !== 'touch') {
        hovered.current = true
        stopTracking.current?.()
        show(delayMs)
      }
    }

    function onTriggerPointerEnter(event: PointerEvent) {
      triggerElement.current = event.currentTarget
      onPointerEnter(event)
    }

    function onPointerOut(event: PointerEvent) {
      const next = event.relatedTarget as Node | null
      if (event.pointerType === 'touch' || event.currentTarget.contains(next)) {
        return
      }

      const destination = event.currentTarget === popover ? triggerElement.current : popover
      hovered.current = destination?.contains(next) ?? false
      if (hovered.current) {
        return
      }

      if (!next || !destination || !popover?.matches(':popover-open')) {
        if (!focused.current) {
          hide()
        }
        return
      }

      const {ownerDocument} = destination
      const pointerId = event.pointerId
      const isInCorridor = getPointerCorridor(event, destination.getBoundingClientRect())
      stopTracking.current?.()

      function finish() {
        stopTracking.current?.()
        if (!focused.current) {
          hide()
        }
      }

      function onPointerMove(move: globalThis.PointerEvent) {
        if (move.pointerId === pointerId && !destination?.contains(move.target as Node) && !isInCorridor(move)) {
          finish()
        }
      }

      function onDocumentPointerOut(out: globalThis.PointerEvent) {
        if (out.pointerId === pointerId && !out.relatedTarget) {
          finish()
        }
      }

      if (!isInCorridor(event)) {
        finish()
        return
      }

      ownerDocument.addEventListener('pointermove', onPointerMove, true)
      ownerDocument.addEventListener('pointerout', onDocumentPointerOut, true)
      stopTracking.current = () => {
        ownerDocument.removeEventListener('pointermove', onPointerMove, true)
        ownerDocument.removeEventListener('pointerout', onDocumentPointerOut, true)
        stopTracking.current = undefined
      }
    }

    function onFocus() {
      const event = tabEvent.current
      tabEvent.current = undefined
      if (event && !event.defaultPrevented) {
        focused.current = true
        show(0)
      }
    }

    function onBlur() {
      focused.current = false
      if (!hovered.current && !stopTracking.current) {
        hide()
      }
    }

    return {
      setPopover,
      hasPopover: popover !== null,
      triggerEvents: {onFocus, onBlur, onClick: hide, onPointerEnter: onTriggerPointerEnter, onPointerOut},
      tooltipEvents: {onPointerEnter, onPointerOut},
    }
  }, [delayMs, popover])
}

export {useTooltip}
