import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\0')
  .filter(file => {
    return file && existsSync(path.join(root, file))
  })

const renames = new Map(
  files
    .filter(file => {
      return /^script\/.+\.(?:[cm]?js|mts)$/.test(file)
    })
    .map(file => {
      return [file, file.replace(/\.(?:[cm]?js|mts)$/, '.ts')]
    }),
)

const mode = process.argv[2] ?? '--dry-run'
if (!['--dry-run', '--write', '--check'].includes(mode)) {
  throw new Error('Usage: node script/migrate-script-extensions.ts [--dry-run|--write|--check]')
}

const destinations = new Set<string>()
for (const [source, target] of renames) {
  if (destinations.has(target) || existsSync(path.join(root, target))) {
    throw new Error(`Cannot rename ${source}: ${target} is already in use`)
  }
  destinations.add(target)
}

function completePathPattern(file: string, allowDotPrefix = false) {
  const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const prefix = allowDotPrefix ? '(\\./)?' : ''
  return new RegExp(`(?<![\\w./-])${prefix}${escaped}(?![\\w./-])`, 'g')
}

const references = [...renames].map(([source, destination]) => {
  return {source, destination, pattern: completePathPattern(source, true)}
})

let pending = false
for (const file of files) {
  const target = renames.get(file)
  if (!target && (!/\.(?:[cm]?[jt]sx?|md|json|ya?ml)$/.test(file) || /\.lock\.yml$/.test(file))) {
    continue
  }
  // Skill docs follow renamed root scripts, but scripts bundled with skills stay unchanged.
  if (file.startsWith('.agents/') && !file.endsWith('.md')) {
    continue
  }
  const original = readFileSync(path.join(root, file), 'utf8')
  let contents = original
  for (const {source, destination, pattern} of references) {
    contents = contents.replaceAll(pattern, (match, prefix: string | undefined) => {
      const directory = path.posix.dirname(file)
      if (directory !== '.' && existsSync(path.join(root, directory, source))) {
        return match
      }
      return `${prefix ?? ''}${destination}`
    })
    const relative = path.posix.relative(path.posix.dirname(file), source)
    if (relative !== source) {
      const specifier = relative.startsWith('.') ? relative : `./${relative}`
      contents = contents.replaceAll(completePathPattern(specifier), specifier.replace(/\.[^.]+$/, '.ts'))
    }
  }
  if (target && (target.endsWith('.test.ts') || target.endsWith('/__tests__/rule-tester.ts'))) {
    contents = contents.replace("import test from 'node:test'", "import {test} from 'vitest'")
    contents = contents.replace(/import \{([^}]+)\} from 'node:test'/g, (_, names: string) => {
      const bindings = names.split(/,\s*/).map(name => {
        if (name === 'before') {
          return 'beforeAll as before'
        }
        if (name === 'after') {
          return 'afterAll as after'
        }
        return name
      })
      return `import {${bindings.join(', ')}} from 'vitest'`
    })
  }
  if (!target && contents === original) {
    continue
  }
  pending = true
  console.log(target ? `${file} -> ${target}` : file)
  if (mode === '--write') {
    if (target) {
      renameSync(path.join(root, file), path.join(root, target))
    }
    if (contents !== original) {
      writeFileSync(path.join(root, target ?? file), contents)
    }
  }
}

if (mode === '--check' && pending) {
  process.exitCode = 1
}
