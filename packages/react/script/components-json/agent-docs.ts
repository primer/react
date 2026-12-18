// Renders agent docs (props, hook APIs, examples, and indexes) from the processed `*.docs.json` and
// `*.hookDocs.json` metadata in `generated/components.json` and `generated/hooks.json`.

type ImportPath =
  | '@primer/react'
  | '@primer/react/deprecated'
  | '@primer/react/experimental'
  | '@primer/react/next'
  | '@primer/react/drafts'

type Prop = {
  name: string
  type: string
  description: string
  required: boolean
  defaultValue: string
  deprecated: boolean
}

type Passthrough = {
  element: string
  url: string
}

type Table = {
  name: string
  props: Array<Prop>
  passthrough: Passthrough | null
}

type Example = {
  filename: string
  name: string
  code: string
}

export type ComponentDocs = Table & {
  importPath: ImportPath
  subcomponents: Array<Table>
  examples: Array<Example>
}

type RawProp = {
  name: string
  type: string
  description?: string
  required?: boolean
  defaultValue?: string
  deprecated?: boolean
}

type RawTable = {
  name: string
  props: Array<RawProp>
  passthrough?: Passthrough
}

type RawStory = {
  id: string
  code?: string
}

export type RawComponent = RawTable & {
  importPath: string
  subcomponents?: Array<RawTable>
  stories?: Array<RawStory>
}

type Returns = {
  type: string
  description: string
}

type RelatedType = {
  name: string
  properties: Array<Prop>
}

export type HookDocs = {
  name: string
  importPath: ImportPath
  deprecated: boolean
  parameters: Array<Prop>
  returns: Returns | null
  relatedTypes: Array<RelatedType>
  examples: Array<Example>
}

export type RawHook = {
  name: string
  importPath: string
  status?: string
  parameters?: Array<RawProp>
  returns?: {
    type?: string
    description?: string
  }
  relatedTypes?: Array<{
    name?: string
    properties?: Array<RawProp>
  }>
  stories?: Array<RawStory>
}

type Kind = 'component' | 'hook'

const importPaths: ReadonlyArray<ImportPath> = [
  '@primer/react',
  '@primer/react/deprecated',
  '@primer/react/experimental',
  '@primer/react/next',
  '@primer/react/drafts',
]

function parseImportPath(value: string, kind: Kind): ImportPath {
  const importPath = importPaths.find(candidate => {
    return candidate === value
  })
  if (!importPath) {
    throw new Error(`Unsupported ${kind} importPath: ${JSON.stringify(value)}.`)
  }
  return importPath
}

function parsePassthrough(name: string, passthrough: Passthrough | undefined): Passthrough | null {
  if (!passthrough) {
    return null
  }
  if (!/^(?:https?:\/\/|\/(?!\/))[^\s<>\\]+$/i.test(passthrough.url)) {
    throw new Error(`Unsupported passthrough URL for ${name}: ${JSON.stringify(passthrough.url)}.`)
  }
  return {
    element: passthrough.element,
    url: passthrough.url,
  }
}

function parseProp(prop: RawProp): Prop {
  return {
    name: prop.name,
    type: prop.type.trim(),
    description: prop.description ?? '',
    required: prop.required ?? false,
    // `.docs.json` uses `""` to mean "no documented default"
    defaultValue: prop.defaultValue?.trim() ?? '',
    deprecated: prop.deprecated ?? false,
  }
}

function parseTable(table: RawTable): Table {
  return {
    name: table.name,
    passthrough: parsePassthrough(table.name, table.passthrough),
    props: table.props.map(parseProp),
  }
}

// Matches story render functions that take no parameters, such as `() => ...` or `function Story() {`
const noParameters = /^(?:function\s*\w*\s*)?\(\s*\)/

/**
 * Stories that take parameters depend on Storybook args, which are not included in the story code, so they are
 * skipped. Stories with identical code are only included once.
 */
function parseExamples(stories: ReadonlyArray<RawStory>): Array<Example> {
  const seen = new Set<string>()
  const examples: Array<Example> = []
  for (const story of stories) {
    const code = story.code?.trim() ?? ''
    if (code === '' || !noParameters.test(code) || seen.has(code)) {
      continue
    }
    const match = /^[a-z0-9-]+--([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(story.id)
    if (!match) {
      throw new Error(`Unsupported Storybook story ID: ${JSON.stringify(story.id)}.`)
    }
    const [id, slug] = match
    seen.add(code)
    const words = slug.replaceAll('-', ' ')
    examples.push({
      filename: `${id}.md`,
      name: words.charAt(0).toUpperCase() + words.slice(1),
      code,
    })
  }
  return examples
}

/**
 * Parse a component entry from `generated/components.json` into a model with
 * defaults applied for optional `.docs.json` fields.
 */
export function parseComponentDocs(component: RawComponent): ComponentDocs {
  if (!/^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*$/.test(component.name)) {
    throw new Error(`Unsafe component name: ${JSON.stringify(component.name)}.`)
  }
  return {
    ...parseTable(component),
    importPath: parseImportPath(component.importPath, 'component'),
    subcomponents: (component.subcomponents ?? []).map(parseTable),
    examples: parseExamples(component.stories ?? []),
  }
}

/**
 * Parse a hook entry from `generated/hooks.json` into a model with defaults applied for optional
 * `.hookDocs.json` fields.
 */
export function parseHookDocs(hook: RawHook): HookDocs {
  if (!/^use[A-Z0-9][A-Za-z0-9]*$/.test(hook.name)) {
    throw new Error(`Unsafe hook name: ${JSON.stringify(hook.name)}.`)
  }
  const returnType = hook.returns?.type?.trim() ?? ''
  return {
    name: hook.name,
    importPath: parseImportPath(hook.importPath, 'hook'),
    deprecated: hook.status === 'deprecated',
    parameters: (hook.parameters ?? []).map(parseProp),
    returns:
      returnType === ''
        ? null
        : {
            type: returnType,
            description: hook.returns?.description ?? '',
          },
    relatedTypes: (hook.relatedTypes ?? []).flatMap(relatedType => {
      if (!relatedType.name) {
        return []
      }
      return [
        {
          name: relatedType.name,
          properties: (relatedType.properties ?? []).map(parseProp),
        },
      ]
    }),
    examples: parseExamples(hook.stories ?? []),
  }
}

type DocsEntry = {
  name: string
  importPath: ImportPath
}

function docsDir(kind: Kind, {name, importPath}: DocsEntry): string {
  const folder = kind === 'component' ? 'components' : 'hooks'
  if (importPath === '@primer/react') {
    return `docs/${folder}/${name}`
  }
  return `docs/${importPath.slice('@primer/react/'.length)}/${folder}/${name}`
}

/**
 * Returns the folder for a component's docs, relative to `dist/`.
 */
export function componentDocsDir(entry: DocsEntry): string {
  return docsDir('component', entry)
}

/**
 * Returns the folder for a hook's docs, relative to `dist/`.
 */
export function hookDocsDir(entry: DocsEntry): string {
  return docsDir('hook', entry)
}

// eslint-disable-next-line github/unescaped-html-literal -- A fixed Markdown line break, not interpolated HTML.
const markdownLineBreak = '<br>'

function escapedCode(value: string) {
  // GFM needs an odd number of slashes before a pipe, but code spans preserve the remaining slashes.
  const escaped = value.replace(/[!-/:-@[-`{-~]/g, character => {
    return `&#${character.charCodeAt(0)};`
  })
  // eslint-disable-next-line github/unescaped-html-literal -- All Markdown and HTML punctuation is encoded above.
  return `<code>${escaped}</code>`
}

function inlineCode(value: string) {
  return value
    .split(/\r\n?|\n/)
    .map(line => {
      if (line.includes('\\|')) {
        return escapedCode(line)
      }
      const escaped = line.replaceAll('|', '\\|')
      const longest = Math.max(0, ...[...escaped.matchAll(/`+/g)].map(match => match[0].length))
      const fence = '`'.repeat(longest + 1)
      const pad = /^`|`$|^ | $/.test(escaped) ? ' ' : ''
      return `${fence}${pad}${escaped}${pad}${fence}`
    })
    .join(markdownLineBreak)
}

function proseText(value: string) {
  return value.replace(/(\\*)\||[<>]|\r\n?|\n/g, (match, escapes: string | undefined) => {
    if (escapes !== undefined) {
      return escapes.length % 2 ? match : `${escapes}\\|`
    }
    if (match === '<') {
      return '&lt;'
    }
    if (match === '>') {
      return '&gt;'
    }
    return markdownLineBreak
  })
}

function prose(value: string) {
  const openers = /(\\*)(`+)/g
  const closers = /`+/g
  const parts: Array<string> = []
  let start = 0
  let opening: RegExpExecArray | null
  while ((opening = openers.exec(value))) {
    const [, escapes, ticks] = opening
    // Outside code an odd escape run consumes only the first backtick. Inside code it consumes none.
    const fence = escapes.length % 2 ? ticks.slice(1) : ticks
    if (!fence) {
      continue
    }
    closers.lastIndex = openers.lastIndex
    let closing: RegExpExecArray | null
    do {
      closing = closers.exec(value)
    } while (closing && closing[0].length !== fence.length)
    if (!closing) {
      continue
    }
    const line = value.slice(openers.lastIndex, closing.index).replace(/\r\n?|\n/g, ' ')
    parts.push(proseText(value.slice(start, openers.lastIndex - fence.length)))
    if (line.includes('\\|')) {
      const normalized = /^ .* $/.test(line) && /[^ ]/.test(line) ? line.slice(1, -1) : line
      parts.push(escapedCode(normalized))
    } else {
      parts.push(`${fence}${line.replaceAll('|', '\\|')}${fence}`)
    }
    start = openers.lastIndex = closers.lastIndex
  }
  parts.push(proseText(value.slice(start)))
  return parts.join('')
}

function renderFields(props: ReadonlyArray<Prop>, label: string) {
  const lines = [`| ${label} | Type | Required | Default | Description |`, '| --- | --- | --- | --- | --- |']
  for (const prop of props) {
    const fields = [
      inlineCode(prop.name),
      inlineCode(prop.type),
      prop.required ? 'Yes' : 'No',
      prop.defaultValue === '' ? '' : inlineCode(prop.defaultValue),
      [prop.deprecated ? '**Deprecated.**' : '', prose(prop.description)].filter(Boolean).join(' '),
    ]
    lines.push(`| ${fields.join(' | ')} |`)
  }
  return lines
}

function renderTable({props, passthrough}: Table) {
  const lines: Array<string> = []
  if (passthrough) {
    lines.push(`Accepts additional props for [${inlineCode(passthrough.element)}](<${passthrough.url}>).`, '')
  }
  if (!props.length) {
    return [...lines, 'No props are documented.', '']
  }
  return [...lines, ...renderFields(props, 'Prop'), '']
}

export function renderPropsDocs(docs: ComponentDocs): string {
  const lines = [`# ${docs.name} props`, '', ...renderTable(docs)]
  if (docs.subcomponents.length) {
    lines.push('## Subcomponents', '')
    for (const table of docs.subcomponents) {
      lines.push(`### ${inlineCode(table.name)}`, '', ...renderTable(table))
    }
  }
  return lines.join('\n')
}

export function renderHookApiDocs(docs: HookDocs): string {
  const lines = [`# ${docs.name}`, '', `Import \`${docs.name}\` from \`${docs.importPath}\`.`, '']
  if (docs.deprecated) {
    lines.push('**Deprecated.**', '')
  }
  lines.push('## Parameters', '')
  if (docs.parameters.length) {
    lines.push(...renderFields(docs.parameters, 'Parameter'), '')
  } else {
    lines.push('No parameters are documented.', '')
  }
  lines.push('## Returns', '')
  if (docs.returns) {
    lines.push(...codeBlock(docs.returns.type, 'ts'), '')
    if (docs.returns.description) {
      lines.push(prose(docs.returns.description), '')
    }
  } else {
    lines.push('No return value is documented.', '')
  }
  if (docs.relatedTypes.length) {
    lines.push('## Related types', '')
    for (const relatedType of docs.relatedTypes) {
      lines.push(`### ${codeSpan(relatedType.name)}`, '')
      if (relatedType.properties.length) {
        lines.push(...renderFields(relatedType.properties, 'Property'), '')
      } else {
        lines.push('No properties are documented.', '')
      }
    }
  }
  return lines.join('\n')
}

type ExamplesSource = DocsEntry & {
  examples: ReadonlyArray<Example>
}

function renderExamplesIndex(docs: ExamplesSource): string {
  return [
    `# ${docs.name} examples`,
    '',
    ...docs.examples.map(example => {
      return `- [${example.name}](${example.filename})`
    }),
    '',
  ].join('\n')
}

function codeBlock(code: string, language: string): Array<string> {
  const longest = Math.max(0, ...[...code.matchAll(/`+/g)].map(match => match[0].length))
  const fence = '`'.repeat(Math.max(3, longest + 1))
  return [`${fence}${language}`, code, fence]
}

// A code span for use outside of tables, where `|` must not be escaped
function codeSpan(value: string) {
  const line = value.replace(/\r\n?|\n/g, ' ')
  const longest = Math.max(0, ...[...line.matchAll(/`+/g)].map(match => match[0].length))
  const fence = '`'.repeat(longest + 1)
  const pad = /^`|`$/.test(line) ? ' ' : ''
  return `${fence}${pad}${line}${pad}${fence}`
}

function renderExampleDoc(docs: DocsEntry, example: Example): string {
  return [
    `# ${docs.name}: ${example.name}`,
    '',
    `Imports are omitted. Import \`${docs.name}\` from \`${docs.importPath}\`.`,
    '',
    ...codeBlock(example.code, 'tsx'),
    '',
  ].join('\n')
}

export const docsIndexPath = 'docs/index.md'

export type DocsIndexEntry = {
  kind: Kind
  name: string
  importPath: ImportPath
  // Paths relative to the component or hook folder
  topics: ReadonlyArray<string>
}

const sections: ReadonlyArray<{kind: Kind; heading: string; label: string}> = [
  {kind: 'component', heading: 'Components', label: 'Component'},
  {kind: 'hook', heading: 'Hooks', label: 'Hook'},
]

/**
 * Renders `docs/index.md`, which lists every component and hook and its topic files, grouped by import path.
 */
export function renderDocsIndex(entries: ReadonlyArray<DocsIndexEntry>): string {
  const lines = ['# Primer React docs', '', 'Links are relative to this file.', '']
  for (const {kind, heading, label} of sections) {
    const ofKind = entries.filter(entry => {
      return entry.kind === kind
    })
    if (!ofKind.length) {
      continue
    }
    lines.push(`## ${heading}`, '')
    for (const importPath of importPaths) {
      const group = ofKind
        .filter(entry => {
          return entry.importPath === importPath
        })
        .sort((a, b) => {
          return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
        })
      if (!group.length) {
        continue
      }
      lines.push(`### \`${importPath}\``, '', `| ${label} | Topics |`, '| --- | --- |')
      for (const entry of group) {
        const dir = docsDir(kind, entry).slice('docs/'.length)
        const topics = entry.topics
          .map(topic => {
            return `[\`${topic}\`](${dir}/${topic})`
          })
          .join(', ')
        lines.push(`| \`${entry.name}\` | ${topics} |`)
      }
      lines.push('')
    }
  }
  return lines.join('\n')
}

/**
 * Returns a map of `dist/`-relative paths to contents for props, hook APIs, examples, and indexes.
 */
export function buildDocs(
  components: ReadonlyArray<RawComponent>,
  hooks: ReadonlyArray<RawHook> = [],
): Map<string, string> {
  const files = new Map<string, string>()
  const owners = new Map<string, string>()
  const entries: Array<DocsIndexEntry> = []

  function claim(dir: string, name: string) {
    const key = dir.toLowerCase()
    const previous = owners.get(key)
    if (previous !== undefined) {
      throw new Error(`Conflicting documentation path ${dir}: ${previous} and ${name}.`)
    }
    owners.set(key, name)
  }

  function addExamples(dir: string, docs: ExamplesSource, topics: Array<string>) {
    if (!docs.examples.length) {
      return
    }
    topics.push('examples/index.md')
    files.set(`${dir}/examples/index.md`, renderExamplesIndex(docs))
    for (const example of docs.examples) {
      const examplePath = `${dir}/examples/${example.filename}`
      if (files.has(examplePath)) {
        throw new Error(`Conflicting example documentation path ${examplePath}.`)
      }
      files.set(examplePath, renderExampleDoc(docs, example))
    }
  }

  for (const component of components) {
    const docs = parseComponentDocs(component)
    const dir = componentDocsDir(docs)
    claim(dir, docs.name)

    const topics = ['props.md']
    files.set(`${dir}/props.md`, renderPropsDocs(docs))
    addExamples(dir, docs, topics)

    entries.push({
      kind: 'component',
      name: docs.name,
      importPath: docs.importPath,
      topics,
    })
  }

  for (const hook of hooks) {
    const docs = parseHookDocs(hook)
    const dir = hookDocsDir(docs)
    claim(dir, docs.name)

    const topics = ['api.md']
    files.set(`${dir}/api.md`, renderHookApiDocs(docs))
    addExamples(dir, docs, topics)

    entries.push({
      kind: 'hook',
      name: docs.name,
      importPath: docs.importPath,
      topics,
    })
  }

  files.set(docsIndexPath, renderDocsIndex(entries))
  return files
}
