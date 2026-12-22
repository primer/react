const channels = ['experimental', 'next'] as const

interface DocumentedEntry {
  name: string
  status?: string
  importPath?: string
}

function isMain({importPath}: DocumentedEntry) {
  return !importPath || importPath === '@primer/react'
}

export function indexComponentDocs<T extends DocumentedEntry>(docs: Iterable<T>) {
  const primary = new Map<string, T>()
  const variants = new Map<string, T>()
  for (const doc of docs) {
    const previous = primary.get(doc.name)
    if (
      !previous ||
      (doc.status !== 'deprecated' && (previous.status === 'deprecated' || (isMain(doc) && !isMain(previous))))
    ) {
      primary.set(doc.name, doc)
    }
    if (doc.status === 'deprecated') continue
    const channel = channels.find(entry => doc.importPath === `@primer/react/${entry}`)
    if (channel) {
      const key = `${doc.name}.${channel}`
      if (!variants.has(key)) variants.set(key, doc)
    }
  }
  for (const [key, doc] of variants) {
    const current = primary.get(doc.name)
    if (current && isMain(current) && current.status !== 'deprecated') primary.set(key, doc)
  }
  return primary
}

// Only colliding entries get a suffix. The export and its parts keep their API names.
export function splitComponentKey(key: string) {
  for (const entry of channels) {
    const suffix = `.${entry}`
    if (key.endsWith(suffix)) {
      return {name: key.slice(0, -suffix.length), entry, importPath: `@primer/react/${entry}`}
    }
  }
  return {name: key}
}
