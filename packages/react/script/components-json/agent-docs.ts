// Renders agent docs (examples and indexes) from the processed `*.docs.json` metadata in
// `generated/components.json`.

type ImportPath =
  | '@primer/react'
  | '@primer/react/deprecated'
  | '@primer/react/experimental'
  | '@primer/react/next'
  | '@primer/react/drafts'

type Example = {
  filename: string
  name: string
  code: string
}

export type ComponentDocs = {
  name: string
  importPath: ImportPath
  examples: Array<Example>
}

type RawStory = {
  id: string
  code?: string
}

export type RawComponent = {
  name: string
  importPath: string
  stories?: Array<RawStory>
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
 * Parse a component entry from `generated/components.json` for its examples.
 */
export function parseComponentDocs(component: RawComponent): ComponentDocs {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(component.name)) {
    throw new Error(`Unsafe component name: ${JSON.stringify(component.name)}.`)
  }
  return {
    name: component.name,
    importPath: parseImportPath(component.importPath),
    examples: parseExamples(component.stories ?? []),
  }
}

/**
 * Returns the folder for a component's docs, relative to `dist/`.
 */
export function componentDocsDir({name, importPath}: Pick<ComponentDocs, 'name' | 'importPath'>): string {
  if (importPath === '@primer/react') {
    return `docs/components/${name}`
  }
  return `docs/${importPath.slice('@primer/react/'.length)}/components/${name}`
}

function renderExamplesIndex(docs: ComponentDocs): string {
  return [
    `# ${docs.name} examples`,
    '',
    ...docs.examples.map(example => {
      return `- [${example.name}](${example.filename})`
    }),
    '',
  ].join('\n')
}

function renderExampleDoc(docs: ComponentDocs, example: Example): string {
  const longest = Math.max(0, ...[...example.code.matchAll(/`+/g)].map(match => match[0].length))
  const fence = '`'.repeat(Math.max(3, longest + 1))
  return [
    `# ${docs.name}: ${example.name}`,
    '',
    `Imports are omitted. Import \`${docs.name}\` from \`${docs.importPath}\`.`,
    '',
    `${fence}tsx`,
    example.code,
    fence,
    '',
  ].join('\n')
}

export const docsIndexPath = 'docs/index.md'

export type DocsIndexEntry = {
  name: string
  importPath: ImportPath
  // Paths relative to the component's folder
  topics: ReadonlyArray<string>
}

/**
 * Renders `docs/index.md`, which lists components with examples, grouped by import path.
 */
export function renderDocsIndex(entries: ReadonlyArray<DocsIndexEntry>): string {
  const lines = [
    '# Component examples',
    '',
    'Links are relative to this file. For exports and prop types, follow the `types` entrypoints in the package root `package.json`.',
    '',
  ]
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
      const dir = componentDocsDir(entry).slice('docs/'.length)
      const topics = entry.topics
        .map(topic => {
          return `[\`${topic}\`](${dir}/${topic})`
        })
        .join(', ')
      lines.push(`| \`${entry.name}\` | ${topics} |`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * Returns a map of `dist/`-relative paths to contents for examples and indexes.
 */
export function buildDocs(components: ReadonlyArray<RawComponent>): Map<string, string> {
  const files = new Map<string, string>()
  const owners = new Map<string, string>()
  const entries: Array<DocsIndexEntry> = []
  for (const component of components) {
    const docs = parseComponentDocs(component)
    const dir = componentDocsDir(docs)
    const key = dir.toLowerCase()
    const previous = owners.get(key)
    if (previous !== undefined) {
      throw new Error(`Conflicting documentation path ${dir}: ${previous} and ${docs.name}.`)
    }
    owners.set(key, docs.name)

    if (docs.examples.length) {
      files.set(`${dir}/examples/index.md`, renderExamplesIndex(docs))
      for (const example of docs.examples) {
        const examplePath = `${dir}/examples/${example.filename}`
        if (files.has(examplePath)) {
          throw new Error(`Conflicting example documentation path ${examplePath}.`)
        }
        files.set(examplePath, renderExampleDoc(docs, example))
      }

      entries.push({
        name: docs.name,
        importPath: docs.importPath,
        topics: ['examples/index.md'],
      })
    }
  }
  files.set(docsIndexPath, renderDocsIndex(entries))
  return files
}
