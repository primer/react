// Builds the component API grader's inventory from the public entry points: each exported
// component and the parts attached to it as static properties.
// eslint-disable-next-line import/no-namespace
import * as main from '../index'
// eslint-disable-next-line import/no-namespace
import * as experimental from '../experimental'
// eslint-disable-next-line import/no-namespace
import * as next from '../next'
// eslint-disable-next-line import/no-namespace
import * as deprecated from '../deprecated'

export const entries: Record<string, Record<string, unknown>> = {main, experimental, next, deprecated}

export type InventoryPart = {name: string; sharedWith?: string}
// `alternates` holds a different component exported under the same name from another entry,
// for example a deprecated or experimental version.
export type InventoryComponent = {
  entries: string[]
  parts: InventoryPart[]
  alternates?: Record<string, {parts: InventoryPart[]}>
}
export type Inventory = Record<string, InventoryComponent>

const componentTypes = [Symbol.for('react.forward_ref'), Symbol.for('react.memo')]

export function isComponent(value: unknown): boolean {
  if (typeof value === 'function') return true
  return (
    typeof value === 'object' && value !== null && componentTypes.includes((value as {$$typeof?: symbol}).$$typeof!)
  )
}

const isPascalCase = (name: string) => /^[A-Z][A-Za-z0-9]*$/.test(name)

export function partsOf(component: unknown): Array<[string, unknown]> {
  if (!component || (typeof component !== 'object' && typeof component !== 'function')) return []
  return Object.entries(component).filter(([name, value]) => isPascalCase(name) && isComponent(value))
}

// When two entries export different components under one name (for example a deprecated
// version), the first entry in `entries` order owns the name and the others are alternates.
export function buildInventory(modules: Record<string, Record<string, unknown>> = entries): Inventory {
  const components = new Map<string, unknown>()
  const alternates: Array<[string, string, unknown]> = []
  const inventory: Inventory = {}
  for (const [entry, exports] of Object.entries(modules)) {
    for (const [name, value] of Object.entries(exports)) {
      if (!isPascalCase(name) || !isComponent(value)) continue
      if (!components.has(name)) components.set(name, value)
      if (components.get(name) !== value) {
        alternates.push([name, entry, value])
        continue
      }
      inventory[name] ??= {entries: [], parts: []}
      inventory[name].entries.push(entry)
    }
  }
  // The first name that exports a part owns it. Later components that reuse it share it.
  const owners = new Map<unknown, string>()
  for (const [name, value] of components) owners.set(value, name)
  for (const [name, value] of components) {
    for (const [part, partValue] of partsOf(value)) if (!owners.has(partValue)) owners.set(partValue, `${name}.${part}`)
  }
  for (const [name, value] of components) {
    inventory[name].parts = partsOf(value).map(([part, partValue]) => {
      const owner = owners.get(partValue)
      return owner === `${name}.${part}` ? {name: part} : {name: part, sharedWith: owner}
    })
  }
  for (const [name, entry, value] of alternates) {
    inventory[name].alternates ??= {}
    inventory[name].alternates[entry] = {
      parts: partsOf(value).map(([part, partValue]) => {
        const owner = owners.get(partValue)
        return owner ? {name: part, sharedWith: owner} : {name: part}
      }),
    }
  }
  return inventory
}

export type HarnessResult = {
  check: string
  verdict: 'pass' | 'fail' | 'n/a' | 'not rendered' | 'not observed'
  detail: string
}

declare module 'vitest' {
  interface TaskMeta {
    componentApiInventory?: Inventory
    componentApiHarness?: {component: string; part: string; results: HarnessResult[]}
  }
}
