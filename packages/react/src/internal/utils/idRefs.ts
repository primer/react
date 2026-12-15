type IdRefList = string | null | undefined | false

/**
 * Merges ID reference lists such as `aria-describedby`. Consumer IDs go first, then the component's IDs. Duplicates
 * are removed, and an empty result returns `undefined` so the attribute is omitted.
 */
export function mergeIdRefs(...values: IdRefList[]): string | undefined {
  return [...new Set(values.flatMap(splitIdRefs))].join(' ') || undefined
}

export function splitIdRefs(value: IdRefList): string[] {
  // ID reference lists are separated by ASCII whitespace; other whitespace is valid inside an ID.
  return value ? value.split(/[\t\n\f\r ]+/).filter(Boolean) : []
}

type LabellingProps = {
  'aria-label'?: string
  'aria-labelledby'?: string
}

/**
 * Resolves `aria-labelledby` for an element the component labels. A consumer `aria-labelledby` replaces the
 * component's label, and a consumer `aria-label` removes it, because `aria-labelledby` takes precedence over
 * `aria-label` when both are set.
 */
export function resolveLabelledBy(consumerProps: LabellingProps, componentLabelledBy: string | undefined) {
  return consumerProps['aria-labelledby'] ?? (consumerProps['aria-label'] ? undefined : componentLabelledBy)
}
