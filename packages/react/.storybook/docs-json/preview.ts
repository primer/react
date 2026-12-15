import docsJson from 'virtual:primer-docs-json'
import {parameters as reactParameters} from '@storybook/react/entry-preview-argtypes'
import type {StrictArgTypes} from 'storybook/internal/types'
import {createDocsLookup, createDocsStoryLookup, toArgTypes, type DocsEntry} from './arg-types'

export const findDocs = createDocsLookup(docsJson as DocsEntry[])
export const findDocsForStory = createDocsStoryLookup(docsJson as DocsEntry[])

const extractDocgenArgTypes = reactParameters.docs.extractArgTypes

/**
 * The React argTypes enhancer applies curated props over builder docgen and lets story overrides take precedence.
 * When the docgen service is enabled, it merges these prepared arg types over its inferred props.
 */
export function extractArgTypes(component: unknown): StrictArgTypes | null {
  const docgen = extractDocgenArgTypes(component)
  const docs = findDocs(component)
  if (!docs) return docgen

  const merged: StrictArgTypes = {}
  for (const [name, argType] of Object.entries(toArgTypes(docs))) {
    const existing = docgen?.[name]
    merged[name] = {...existing, ...argType, table: {...existing?.table, ...argType.table}}
  }
  return merged
}
