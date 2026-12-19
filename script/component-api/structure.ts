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

// Each documented component's directory, from its docs.json. A deprecated entry yields to a current
// one with the same name, so `Tooltip` resolves to the TooltipV2 directory.
export function documentedComponents(srcRoot: string) {
  const found = new Map<string, {dir: string; status: string | undefined}>()
  if (!existsSync(srcRoot)) return found
  for (const file of docsFiles(path.resolve(srcRoot, '../../..'))) {
    const dir = path.dirname(file)
    if (dir === srcRoot || bucketDirs.has(path.relative(srcRoot, dir))) continue
    const {name, status}: {name?: unknown; status?: string} = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof name !== 'string') continue
    const previous = found.get(name)
    if (!previous || (previous.status === 'deprecated' && status !== 'deprecated')) found.set(name, {dir, status})
  }
  return found
}

export function findComponentDir(srcRoot: string, component: string) {
  const documented = documentedComponents(srcRoot).get(component)
  if (documented) return documented.dir
  for (const candidate of [component, path.join('experimental', component), path.join('next', component)]) {
    const dir = path.join(srcRoot, candidate)
    if (existsSync(dir) && statSync(dir).isDirectory()) return dir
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
