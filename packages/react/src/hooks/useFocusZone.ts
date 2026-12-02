import React, {useEffect} from 'react'
import {focusZone} from '@primer/behaviors'
import type {FocusZoneSettings} from '@primer/behaviors'
import {useProvidedRefOrCreate} from './useProvidedRefOrCreate'
export {FocusKeys} from '@primer/behaviors'
export type {Direction} from '@primer/behaviors'

export interface FocusZoneHookSettings extends Omit<FocusZoneSettings, 'activeDescendantControl'> {
  /**
   * Optional ref for the container that holds all elements participating in arrow key focus.
   * If one is not passed, we will create one for you and return it from the hook.
   */
  containerRef?: React.RefObject<HTMLElement | null>

  /**
   * If using the "active descendant" focus pattern, pass `true` or a ref to the controlling
   * element. If a ref object is not passed, we will create one for you.
   */
  activeDescendantFocus?: boolean | React.RefObject<HTMLElement | null>

  /**
   * Set to true to disable the focus zone and clean up listeners. Can be re-enabled at
   * any time.
   */
  disabled?: boolean

  /**
   * Set to true to allow focus to move to elements that are dynamically prepended to the container.
   */
  focusPrependedElements?: boolean
}

export function useFocusZone(
  settings: FocusZoneHookSettings = {},
  dependencies: React.DependencyList = [],
): {
  containerRef: React.RefObject<HTMLElement | null>
  activeDescendantControlRef: React.RefObject<HTMLElement | null>
} {
  const containerRef = useProvidedRefOrCreate(settings.containerRef)
  const useActiveDescendant = !!settings.activeDescendantFocus
  const passedActiveDescendantRef =
    typeof settings.activeDescendantFocus === 'boolean' || !settings.activeDescendantFocus
      ? undefined
      : settings.activeDescendantFocus
  const activeDescendantControlRef = useProvidedRefOrCreate(passedActiveDescendantRef)
  const disabled = settings.disabled
  const zone = React.useRef<{
    dependencies: React.DependencyList
    controller?: AbortController
  } | null>(null)

  // Reconcile committed targets without restarting the zone on unrelated renders.
  useEffect(() => {
    const currentDependencies = [
      disabled,
      containerRef.current,
      activeDescendantControlRef.current,
      useActiveDescendant,
      ...dependencies,
    ]
    if (
      zone.current &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Caller dependencies synchronize external focus listeners.
      currentDependencies.length === zone.current.dependencies.length &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Keep focus listeners active when caller dependencies have not changed.
      currentDependencies.every((dependency, index) => {
        return Object.is(dependency, zone.current?.dependencies[index])
      })
    ) {
      return
    }

    zone.current?.controller?.abort()
    const currentZone: NonNullable<typeof zone.current> = {
      dependencies: currentDependencies,
    }
    zone.current = currentZone
    if (
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Disabled zones must remove their external listeners.
      !disabled &&
      containerRef.current instanceof HTMLElement &&
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Active-descendant listeners require an attached controlling element.
      (!useActiveDescendant || activeDescendantControlRef.current instanceof HTMLElement)
    ) {
      const vanillaSettings: FocusZoneSettings = {
        ...settings,
        activeDescendantControl: activeDescendantControlRef.current ?? undefined,
      }
      currentZone.controller = focusZone(containerRef.current, vanillaSettings)
    }
  })

  useEffect(() => {
    return () => {
      zone.current?.controller?.abort()
      zone.current = null
    }
  }, [])

  return {containerRef, activeDescendantControlRef}
}
