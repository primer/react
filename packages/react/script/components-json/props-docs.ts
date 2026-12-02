// Renders `props.md` files from the processed `*.docs.json` metadata in `generated/components.json`.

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

export type PropsDocs = Table & {
  importPath: ImportPath
  subcomponents: Array<Table>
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

export type RawComponent = RawTable & {
  importPath: string
  subcomponents?: Array<RawTable>
}

const importPaths: ReadonlyArray<ImportPath> = [
  '@primer/react',
  '@primer/react/deprecated',
  '@primer/react/experimental',
  '@primer/react/next',
  '@primer/react/drafts',
]

function parseImportPath(value: string): ImportPath {
  const importPath = importPaths.find(candidate => {
    return candidate === value
  })
  if (!importPath) {
    throw new Error(`Unsupported component importPath: ${JSON.stringify(value)}.`)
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

function parseTable(table: RawTable): Table {
  return {
    name: table.name,
    passthrough: parsePassthrough(table.name, table.passthrough),
    props: table.props.map(prop => {
      return {
        name: prop.name,
        type: prop.type.trim(),
        description: prop.description ?? '',
        required: prop.required ?? false,
        // `.docs.json` uses `""` to mean "no documented default"
        defaultValue: prop.defaultValue?.trim() ?? '',
        deprecated: prop.deprecated ?? false,
      }
    }),
  }
}

/**
 * Parse a component entry from `generated/components.json` into a model with
 * defaults applied for optional `.docs.json` fields.
 */
export function parsePropsDocs(component: RawComponent): PropsDocs {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(component.name)) {
    throw new Error(`Unsafe component name: ${JSON.stringify(component.name)}.`)
  }
  return {
    ...parseTable(component),
    importPath: parseImportPath(component.importPath),
    subcomponents: (component.subcomponents ?? []).map(parseTable),
  }
}

/**
 * Returns the path of the `props.md` file, relative to `dist/`.
 */
export function propsDocsPath({name, importPath}: PropsDocs): string {
  if (importPath === '@primer/react') {
    return `docs/components/${name}/props.md`
  }
  return `docs/${importPath.slice('@primer/react/'.length)}/components/${name}/props.md`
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

function renderTable({props, passthrough}: Table) {
  const lines: Array<string> = []
  if (passthrough) {
    lines.push(`Accepts additional props for [${inlineCode(passthrough.element)}](<${passthrough.url}>).`, '')
  }
  if (!props.length) {
    return [...lines, 'No props are documented.', '']
  }
  lines.push('| Prop | Type | Required | Default | Description |', '| --- | --- | --- | --- | --- |')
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
  return [...lines, '']
}

export function renderPropsDocs(docs: PropsDocs): string {
  const lines = [`# ${docs.name} props`, '', ...renderTable(docs)]
  if (docs.subcomponents.length) {
    lines.push('## Subcomponents', '')
    for (const table of docs.subcomponents) {
      lines.push(`### ${inlineCode(table.name)}`, '', ...renderTable(table))
    }
  }
  return lines.join('\n')
}

export const docsIndexPath = 'docs/index.md'

export type DocsIndexEntry = {
  name: string
  importPath: ImportPath
  // `dist/`-relative paths to each topic file for the component
  files: ReadonlyArray<string>
}

/**
 * Renders `docs/index.md`, which lists every component and its topic files, grouped by import path.
 */
export function renderDocsIndex(entries: ReadonlyArray<DocsIndexEntry>): string {
  const lines = ['# Component docs', '', 'Links are relative to this file.', '']
  for (const importPath of importPaths) {
    const group = entries
      .filter(entry => {
        return entry.importPath === importPath
      })
      .sort((a, b) => {
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
      })
    if (!group.length) {
      continue
    }
    lines.push(`## \`${importPath}\``, '', '| Component | Topics |', '| --- | --- |')
    for (const entry of group) {
      const topics = entry.files
        .map(file => {
          return `[\`${file.slice(file.lastIndexOf('/') + 1)}\`](${file.slice('docs/'.length)})`
        })
        .join(', ')
      lines.push(`| \`${entry.name}\` | ${topics} |`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * Returns a map of `dist/`-relative file paths to contents, including `props.md` for each component and
 * `docs/index.md`. Throws if two components resolve to the same path on a case-insensitive file system.
 */
export function buildDocs(components: ReadonlyArray<RawComponent>): Map<string, string> {
  const files = new Map<string, string>()
  const owners = new Map<string, string>()
  const entries: Array<DocsIndexEntry> = []
  for (const component of components) {
    const docs = parsePropsDocs(component)
    const filePath = propsDocsPath(docs)
    const key = filePath.toLowerCase()
    const previous = owners.get(key)
    if (previous !== undefined) {
      throw new Error(`Conflicting props documentation path ${filePath}: ${previous} and ${docs.name}.`)
    }
    owners.set(key, docs.name)
    files.set(filePath, renderPropsDocs(docs))
    entries.push({
      name: docs.name,
      importPath: docs.importPath,
      files: [filePath],
    })
  }
  files.set(docsIndexPath, renderDocsIndex(entries))
  return files
}
