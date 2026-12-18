import React from 'react'
import {warning} from '../utils/warning'
import {isSlot} from '../utils/is-slot'
import type {SlotMarker} from '../utils/types'

/**
 * useSlots - Extract slot components from children for SSR-compatible slot APIs.
 *
 * Given a list of children and a config mapping slot names to component types,
 * separates children into two groups: matched slots and the rest.
 *
 *   Config: { leadingVisual: LeadingVisual, description: Description }
 *
 *   Children:             Matching:              Output:
 *   +----------------+                           slots = {
 *   | LeadingVisual  |   -> matches slot 0  -->    leadingVisual: <LeadingVisual />
 *   | "Project name" |   -> no match        -->    description: <Description />
 *   | Description    |   -> matches slot 1  -->  }
 *   | TrailingVisual |   -> no match        -->  rest = ["Project name", <TrailingVisual />]
 *   +----------------+
 *
 * Performance-sensitive: called per item in lists (e.g. 100-item ActionList
 * calls this 101 times per render).
 *
 * Once all slots are filled, remaining children skip matching entirely in
 * production (single integer comparison). In dev, we still scan for duplicates
 * to emit a warning.
 *
 *   Flow per child:
 *
 *   child ──> isValidElement? ──no──> rest[]
 *              |
 *             yes
 *              |
 *              v
 *          all slots filled? ──yes──> rest[] (prod)
 *              |                       |
 *             no                  [dev: check for
 *              |                   duplicate warning]
 *              v
 *          match against unfilled slots
 *              |
 *         found match? ──no──> rest[]
 *              |
 *             yes
 *              |
 *              v
 *          slots[key] = child, slotsFound++
 *
 * Slot config supports three matcher styles:
 *   1. Component reference:  { visual: LeadingVisual }
 *   2. Component + test fn:  { block: [Description, props => props.variant === 'block'] }
 *   3. Every match:          { actions: [TrailingAction, {multiple: true}] }
 *
 * A multiple slot collects every matching child, in order, into an array.
 * Any slot with no matches is undefined.
 */

// --- Types ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Props = any
type ComponentMatcher = React.ElementType<Props>
type ComponentAndPropsMatcher = [ComponentMatcher, (props: Props) => boolean]
type MultipleMatcher = [ComponentMatcher, {multiple: true}]
type Matcher = ComponentMatcher | ComponentAndPropsMatcher | MultipleMatcher

export type SlotConfig = Record<string, Matcher>

type SlotElements<Config extends SlotConfig> = {
  [Property in keyof Config]: SlotValue<Config[Property]>
}

type SlotValue<Match extends Matcher> = Match extends React.ElementType
  ? React.ReactElement<React.ComponentPropsWithoutRef<Match>, Match>
  : Match extends readonly [infer ElementType extends React.ElementType, infer Options]
    ? Options extends {multiple: true}
      ? Array<React.ReactElement<React.ComponentPropsWithoutRef<ElementType>, ElementType>>
      : React.ReactElement<React.ComponentPropsWithoutRef<ElementType>, ElementType>
    : never

// --- Matching ---

/** Check if a child element matches a slot config entry, either by direct type comparison or slot symbol. */
function childMatchesSlot(child: React.ReactElement, slotValue: Matcher): boolean {
  if (Array.isArray(slotValue)) {
    const [component, test] = slotValue
    return (
      (child.type === component || isSlot(child, component as SlotMarker)) &&
      (typeof test !== 'function' || test(child.props))
    )
  }
  return child.type === slotValue || isSlot(child, slotValue as SlotMarker)
}

// --- Hook ---

/** Extract slot components from children. See file header for details. */
export function useSlots<Config extends SlotConfig>(
  children: React.ReactNode,
  config: Config,
): [Partial<SlotElements<Config>>, React.ReactNode[]] {
  const rest: React.ReactNode[] = []
  const keys = Object.keys(config)
  const values = Object.values(config)
  const totalSlots = keys.length

  // Keep unmatched keys present, with an undefined value.
  const slots: Record<string, React.ReactElement | React.ReactElement[] | undefined> = {}
  for (const key of keys) {
    slots[key] = undefined
  }
  const hasMultiple = values.some(isMultiple)

  let slotsFound = 0

  const visit = (child: React.ReactNode, keyedChild?: React.ReactNode) => {
    if (!React.isValidElement(child)) {
      rest.push(child)
      return
    }

    // Multiple slots never fill, so they keep scanning for more matches.
    if (slotsFound === totalSlots) {
      if (__DEV__ && warnIfDuplicate(child, keys, values, totalSlots)) {
        return
      }
      rest.push(child)
      return
    }

    // Try to match child against a slot
    const matchedIndex = findMatchingSlot(child, values, totalSlots)

    if (matchedIndex === -1) {
      if (__DEV__) {
        warnIfDisplayNameMatchesWithoutMarker(child, keys, values, totalSlots)
      }
      rest.push(child)
      return
    }

    const slotKey = keys[matchedIndex]
    const slot = slots[slotKey]

    if (Array.isArray(slot)) {
      slot.push(keyedChild as React.ReactElement)
      return
    }

    if (isMultiple(values[matchedIndex])) {
      slots[slotKey] = [keyedChild as React.ReactElement]
      return
    }

    // Duplicate: slot already filled by an earlier child
    if (slot !== undefined) {
      if (__DEV__) {
        warning(true, `Found duplicate "${String(slotKey)}" slot. Only the first will be rendered.`)
      }
      return
    }

    slots[slotKey] = child
    slotsFound++
  }

  if (hasMultiple) {
    // Multiple slots render their matches as an array, so they take the copy `map` keys by position in `children`.
    // `map` skips the children it passes as null, and it walks `children` once so one-shot iterators still work.
    const visited: React.ReactNode[] = []
    const keyedChildren =
      // eslint-disable-next-line @eslint-react/no-children-map
      React.Children.map(children, child => {
        visited.push(child)
        return child
      }) ?? []
    let keyedIndex = 0
    for (const child of visited) {
      visit(child, child != null ? keyedChildren[keyedIndex++] : undefined)
    }
  } else {
    // eslint-disable-next-line github/array-foreach
    React.Children.forEach(children, child => visit(child))
  }

  return [slots as Partial<SlotElements<Config>>, rest]
}

// --- Helpers ---

function isMultiple(slotValue: Matcher): slotValue is MultipleMatcher {
  return Array.isArray(slotValue) && typeof slotValue[1] !== 'function'
}

/**
 * Find the first slot config entry matching this child.
 * Returns the config index, or -1 if no match.
 */
function findMatchingSlot(child: React.ReactElement, values: Array<Matcher>, totalSlots: number): number {
  for (let i = 0; i < totalSlots; i++) {
    if (childMatchesSlot(child, values[i])) return i
  }
  return -1
}

/**
 * Dev-only: check if a child duplicates an already-filled slot.
 * Returns true (and warns) if a duplicate is found, false otherwise.
 * Used in the short-circuit path where all slots are already filled.
 */
function warnIfDuplicate(
  child: React.ReactElement,
  keys: Array<string | number | symbol>,
  values: Array<Matcher>,
  totalSlots: number,
): boolean {
  for (let i = 0; i < totalSlots; i++) {
    if (childMatchesSlot(child, values[i])) {
      warning(true, `Found duplicate "${String(keys[i])}" slot. Only the first will be rendered.`)
      return true
    }
  }
  return false
}

/**
 * Dev-only: detect children whose displayName matches a slot's component
 * displayName but that don't share the `__SLOT__` marker. Catches a common
 * footgun where a wrapper around a slot component forgets to copy the marker.
 */
function warnIfDisplayNameMatchesWithoutMarker(
  child: React.ReactElement,
  keys: Array<string | number | symbol>,
  values: Array<Matcher>,
  totalSlots: number,
): void {
  const childType = child.type as {displayName?: string; name?: string} | string | undefined
  if (typeof childType !== 'function' && typeof childType !== 'object') return
  const childName = (childType as {displayName?: string; name?: string}).displayName

  if (!childName) return

  for (let i = 0; i < totalSlots; i++) {
    const slotValue = values[i]
    const component = (Array.isArray(slotValue) ? slotValue[0] : slotValue) as {
      displayName?: string
      name?: string
    }
    const slotName = component.displayName
    if (slotName && slotName === childName) {
      warning(
        true,
        `useSlots: child with displayName "${childName}" matches slot "${String(keys[i])}" by name but is missing the \`__SLOT__\` marker. ` +
          `Did you forget to copy the marker? Use \`asSlot(wrapper, ParentSlotComponent)\` to copy it.`,
      )
      return
    }
  }
}
