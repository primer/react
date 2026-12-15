import type {SBType, StrictArgTypes} from 'storybook/internal/types'

export type DocsProp = {
  name: string
  type?: string
  description?: string
  defaultValue?: string
  required?: boolean
  deprecated?: boolean
}

export type DocsEntry = {
  name: string
  status?: string
  importPath?: string
  a11yReviewed?: string
  props: DocsProp[]
  stories?: Array<{id: string}>
  subcomponents?: DocsEntry[]
}

const MAX_RADIO_OPTIONS = 5

/**
 * Returns the values of a union of string literals, such as `'small' | 'medium'`, or `undefined` for any other type
 */
export function parseStringLiteralUnion(type: string): string[] | undefined {
  const members = type
    .split('|')
    .map(member => member.trim())
    .filter(member => member !== '' && member !== 'undefined')
  const values = members.map(member => /^(['"])(.*)\1$/.exec(member)?.[2])

  if (values.length === 0 || values.some(value => value === undefined)) return undefined
  return values as string[]
}

function getTypeAndControl(type: string | undefined): {
  type?: SBType
  control?: StrictArgTypes[string]['control']
  options?: string[]
} {
  const trimmed = type?.trim()

  if (trimmed === 'boolean') return {type: {name: 'boolean'}, control: {type: 'boolean'}}
  if (trimmed === 'string') return {type: {name: 'string'}, control: {type: 'text'}}
  if (trimmed === 'number') return {type: {name: 'number'}, control: {type: 'number'}}

  const options = trimmed ? parseStringLiteralUnion(trimmed) : undefined
  if (options) {
    return {
      type: {name: 'enum', value: options},
      control: {type: options.length > MAX_RADIO_OPTIONS ? 'select' : 'radio'},
      options,
    }
  }

  return {}
}

export function toArgTypes(docs: DocsEntry): StrictArgTypes {
  const argTypes: StrictArgTypes = {}

  for (const prop of docs.props) {
    const {type, control, options} = getTypeAndControl(prop.type)
    const description = prop.deprecated ? `**Deprecated.** ${prop.description ?? ''}`.trim() : prop.description

    argTypes[prop.name] = {
      name: prop.name,
      ...(description !== undefined && {description}),
      ...(type && {type: {...type, required: Boolean(prop.required)} as SBType}),
      ...(control && {control}),
      ...(options && {options}),
      table: {
        ...(prop.type && {type: {summary: prop.type}}),
        ...(prop.defaultValue && {defaultValue: {summary: prop.defaultValue}}),
      },
    }
  }

  return argTypes
}

type Component = object

export function getDocsPageEntry(componentDocs: DocsEntry | undefined, storyDocs: DocsEntry | undefined) {
  if (!componentDocs) return storyDocs
  if (!storyDocs) return componentDocs

  return {
    ...componentDocs,
    status: componentDocs.status ?? storyDocs.status,
    a11yReviewed: componentDocs.a11yReviewed ?? storyDocs.a11yReviewed,
    importPath: componentDocs.importPath ?? storyDocs.importPath,
  }
}

type DocsStory = {
  name: string
  tags: readonly string[]
  usesMount: boolean
  parameters: {
    __isArgsStory?: boolean
    docs?: {story?: {inline?: boolean}}
  }
}

export function selectDocsStories<Story extends DocsStory>(stories: readonly Story[], filterByAutodocs: boolean) {
  const eligible = filterByAutodocs ? stories.filter(story => story.tags.includes('autodocs')) : stories
  const firstStory = eligible.at(0)
  const supportsControls = (story: Story) =>
    story.parameters.__isArgsStory && !story.usesMount && story.parameters.docs?.story?.inline !== false

  const controlsStory =
    firstStory && supportsControls(firstStory)
      ? firstStory
      : eligible.find(story => story.name === 'Playground' && supportsControls(story))
  const primary = controlsStory ?? firstStory

  return {primary, controlsStory, remaining: eligible.filter(story => story !== primary && !story.usesMount)}
}

export function createDocsStoryLookup(entries: DocsEntry[]) {
  const byGroup = new Map<string, DocsEntry | null>()
  for (const entry of entries) {
    for (const {id} of entry.stories ?? []) {
      const group = id.split('--')[0]
      if (entry.importPath === '@primer/react/deprecated' && !group.startsWith('deprecated-')) continue
      const previous = byGroup.get(group)
      byGroup.set(group, previous === undefined || previous === entry ? entry : null)
    }
  }
  return (id: string | undefined) => (id ? (byGroup.get(id.split('--')[0]) ?? undefined) : undefined)
}

/**
 * Finds the docs.json entry for a component by its `displayName` or function name. Matching a compound component
 * (`ActionList`) also registers the members it exposes (`ActionList.Item`), which don't all set a `displayName`.
 *
 * Names documented by more than one docs.json (such as a component and its deprecated version) can't be told apart
 * by name, so they aren't matched.
 */
export function createDocsLookup(entries: DocsEntry[]) {
  const byName = new Map<string, DocsEntry | null>()
  const byComponent = new WeakMap<Component, DocsEntry>()

  for (const entry of entries) {
    for (const docs of [entry, ...(entry.subcomponents ?? [])]) {
      byName.set(docs.name, byName.has(docs.name) ? null : docs)
    }
  }

  function register(component: Component, docs: DocsEntry) {
    byComponent.set(component, docs)

    for (const sub of docs.subcomponents ?? []) {
      let target: unknown = component
      for (const segment of sub.name.split('.').slice(1)) {
        target = target ? (target as Record<string, unknown>)[segment] : undefined
      }
      if (target && (typeof target === 'object' || typeof target === 'function') && !byComponent.has(target)) {
        byComponent.set(target, sub)
      }
    }
  }

  return function findDocs(component: unknown): DocsEntry | undefined {
    if (!component || (typeof component !== 'object' && typeof component !== 'function')) return undefined

    const known = byComponent.get(component)
    if (known) return known

    const {displayName, name, render, __docgenInfo} = component as {
      displayName?: string
      name?: string
      render?: {displayName?: string; name?: string}
      __docgenInfo?: {displayName?: string}
    }
    const docs = [displayName, __docgenInfo?.displayName, name, render?.displayName, render?.name]
      .map(candidate => (candidate ? byName.get(candidate) : undefined))
      .find(candidate => candidate !== undefined)
    if (docs) register(component, docs)
    return docs ?? undefined
  }
}
