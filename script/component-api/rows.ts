import type {CheckRow, ComponentEntry, ComponentPart, Verdict} from './types.ts'

export function list(items: ReadonlyArray<string>, limit = 6) {
  if (items.length <= limit) return items.join(', ')
  return `${items.slice(0, limit).join(', ')} and ${items.length - limit} more`
}

export function row(id: string, verdict: Verdict, evidence: string, reason?: string): CheckRow {
  return {id, verdict, evidence, ...(reason ? {reason} : {})}
}

export function documents(entry: ComponentEntry, name: string) {
  return entry.props.some(prop => prop.name === name)
}

export function ownParts(component: string, parts: ReadonlyArray<ComponentPart>) {
  return [component, ...parts.map(part => `${component}.${part.name}`)]
}
