/** Joins space-separated ID references for ARIA attributes, dropping empty and repeated IDs. */
export function joinIds(...values: Array<string | false | null | undefined>): string | undefined {
  const ids = new Set(values.flatMap(value => (value ? value.split(/\s+/) : [])).filter(Boolean))
  return ids.size > 0 ? [...ids].join(' ') : undefined
}
