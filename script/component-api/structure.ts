import assert from 'node:assert/strict'
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {row} from './rows.ts'

export function docsFiles(repoRoot: string) {
  const walk = (dir: string): Array<string> => {
    return readdirSync(dir).flatMap(name => {
      const full = path.join(dir, name)
      return statSync(full).isDirectory() ? walk(full) : [full]
    })
  }
  return walk(path.join(repoRoot, 'packages/react/src'))
    .filter(file => file.endsWith('.docs.json'))
    .sort()
}

export function isTestFile(file: string) {
  return /\.(test|spec)\.[jt]sx?$/.test(file) || file.split(path.sep).includes('__tests__')
}

export function isSourceFile(file: string) {
  return /\.[jt]sx?$/.test(file) && !isTestFile(file) && !/\.(stories|figma|docs)\.[jt]sx?$|\.d\.ts$/.test(file)
}

export function walk(dir: string): Array<string> {
  return readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return name === 'node_modules' ? [] : walk(full)
    return [full]
  })
}

// Directories under src that hold several entry points' re-exports, not one component.
const bucketDirs = new Set(['deprecated', 'experimental', 'next'])

export interface DocumentedComponent {
  dir: string
  name: string
  status?: string
  id?: unknown
  sharedName?: boolean
}

// Keep the existing name for the first current entry. Other current entries with the same name
// use their docs IDs, so adding a variant doesn't change the original component's grade history.
export function documentedComponents(srcRoot: string) {
  const found = new Map<string, DocumentedComponent>()
  const entries: Array<DocumentedComponent> = []
  if (!existsSync(srcRoot)) return found
  for (const file of docsFiles(path.resolve(srcRoot, '../../..'))) {
    const dir = path.dirname(file)
    if (dir === srcRoot || bucketDirs.has(path.relative(srcRoot, dir))) continue
    const {name, status, id}: {name?: unknown; status?: string; id?: unknown} = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof name !== 'string') continue
    const entry: DocumentedComponent = {dir, name, status, id}
    entries.push(entry)
    const previous = found.get(name)
    if (!previous || (previous.status === 'deprecated' && status !== 'deprecated')) found.set(name, entry)
  }
  for (const entry of entries) {
    const primary = found.get(entry.name)
    if (!primary || entry.status === 'deprecated' || primary.dir === entry.dir) continue
    assert(
      typeof entry.id === 'string' && entry.id && !found.has(entry.id),
      `Expected a unique docs ID for ${entry.dir}`,
    )
    primary.sharedName = true
    found.set(entry.id, {...entry, sharedName: true})
  }
  return found
}

export function findComponent(srcRoot: string, component: string): DocumentedComponent | null {
  const documented = documentedComponents(srcRoot).get(component)
  if (documented) return documented
  for (const candidate of [component, path.join('experimental', component), path.join('next', component)]) {
    const dir = path.join(srcRoot, candidate)
    if (existsSync(dir) && statSync(dir).isDirectory()) return {dir, name: component}
  }
  return null
}

export function checkStructure(srcRoot: string, componentDir: string, component: string) {
  const relative = path.relative(srcRoot, componentDir).split(path.sep).join('/')
  const allowed = [component, `experimental/${component}`, `next/${component}`]
  // PascalCase component name
  if (/^[A-Z][A-Za-z0-9]*$/.test(component) && allowed.includes(relative))
    return row('STRUCTURE-01', 'PASS', `Component directory is src/${relative}.`)
  return row('STRUCTURE-01', 'GAP', `Component directory is src/${relative}.`)
}
