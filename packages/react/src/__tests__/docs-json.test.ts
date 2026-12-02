import fs from 'node:fs'
import path from 'node:path'
import glob from 'fast-glob'
import {describe, expect, it} from 'vitest'
// eslint-disable-next-line import/no-namespace
import * as root from '../index'
// eslint-disable-next-line import/no-namespace
import * as deprecated from '../deprecated'
// eslint-disable-next-line import/no-namespace
import * as experimental from '../experimental'
// eslint-disable-next-line import/no-namespace
import * as next from '../next'

const ROOT_DIR = path.resolve(__dirname, '..', '..')

const entrypoints: Partial<Record<string, Record<string, unknown>>> = {
  '@primer/react': root,
  '@primer/react/deprecated': deprecated,
  '@primer/react/experimental': experimental,
  '@primer/react/next': next,
}

type DocsFile = {
  name: string
  importPath: string
  subcomponents?: Array<{
    name: string
  }>
}

const componentTypes = new Set([Symbol.for('react.forward_ref'), Symbol.for('react.memo')])

function isComponent(name: string, value: unknown): boolean {
  if (!/^[A-Z]/.test(name)) {
    return false
  }
  if (typeof value === 'function') {
    return true
  }
  // Excludes non-component objects such as contexts
  return typeof value === 'object' && value !== null && componentTypes.has((value as {$$typeof?: symbol}).$$typeof!)
}

function resolveExport(module: Record<string, unknown>, name: string): unknown {
  let value: unknown = module
  for (const key of name.split('.')) {
    if ((typeof value !== 'object' && typeof value !== 'function') || value === null) {
      return undefined
    }
    value = (value as Record<string, unknown>)[key]
  }
  return value
}

const docsFiles = glob.sync('src/**/*.docs.json', {cwd: ROOT_DIR}).map(file => {
  const docs: DocsFile = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, file), 'utf8'))
  return {
    file,
    docs,
  }
})

function getDocumentedComponents(): Set<unknown> {
  const documented = new Set<unknown>()
  for (const {docs} of docsFiles) {
    const module = entrypoints[docs.importPath]
    if (!module) {
      continue
    }
    for (const name of [docs.name, ...(docs.subcomponents ?? []).map(({name}) => name)]) {
      const value = resolveExport(module, name)
      if (value !== undefined) {
        documented.add(value)
      }
    }
  }
  return documented
}

describe('*.docs.json', () => {
  it('exports each documented component from its importPath', () => {
    const missing = docsFiles
      .filter(({docs}) => {
        const module = entrypoints[docs.importPath]
        return !module || !isComponent(docs.name, resolveExport(module, docs.name))
      })
      .map(({file, docs}) => {
        return `${file}: ${docs.name} from ${docs.importPath}`
      })
    expect(missing).toEqual([])
  })

  it('documents every exported component', () => {
    const documented = getDocumentedComponents()
    const undocumented: Array<string> = []
    for (const [importPath, module = {}] of Object.entries(entrypoints)) {
      for (const [name, value] of Object.entries(module)) {
        if (isComponent(name, value) && !documented.has(value)) {
          undocumented.push(`${importPath}: ${name}`)
        }
      }
    }
    expect(undocumented).toEqual([])
  })
})
