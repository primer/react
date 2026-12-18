// @ts-nocheck: Migrated from JavaScript without changing its runtime behavior.
export function list(items, limit = 6) {
  if (items.length <= limit) return items.join(', ')
  return `${items.slice(0, limit).join(', ')} and ${items.length - limit} more`
}

export function row(id, verdict, evidence, reason) {
  return {id, verdict, evidence, ...(reason ? {reason} : {})}
}

export const documents = (entry, name) => entry.props.some(prop => prop.name === name)
export const ownParts = (component, parts) => [component, ...parts.map(part => `${component}.${part.name}`)]
