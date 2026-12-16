import {execFileSync} from 'node:child_process'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {format, resolveConfig} from 'prettier'

const placeholder = '**Unreleased**'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageJsonPath = 'packages/react/package.json'
const migrationDirectory = path.join(root, 'packages/react/docs/migration')

export function fillMigrationVersions(source: string, version: string): string {
  return source.replaceAll(placeholder, version)
}

function listMarkdownFiles(directory: string): Array<string> {
  return readdirSync(directory, {withFileTypes: true, recursive: true})
    .filter(entry => {
      return entry.isFile() && entry.name.endsWith('.md')
    })
    .map(entry => {
      return path.join(entry.parentPath, entry.name)
    })
}

function readVersion(source: string): string {
  const {version} = JSON.parse(source) as {version?: unknown}
  if (typeof version !== 'string') {
    throw new Error(`Expected a version in ${packageJsonPath}`)
  }
  return version
}

async function main() {
  const version = readVersion(readFileSync(path.join(root, packageJsonPath), 'utf8'))
  const previous = readVersion(execFileSync('git', ['show', `HEAD:${packageJsonPath}`], {cwd: root, encoding: 'utf8'}))

  if (version === previous) {
    // eslint-disable-next-line no-console
    console.log(`@primer/react is still ${version}; leaving ${placeholder} migration entries unchanged.`)
    return
  }

  for (const file of listMarkdownFiles(migrationDirectory)) {
    const source = readFileSync(file, 'utf8')
    const filled = fillMigrationVersions(source, version)
    if (filled === source) {
      continue
    }

    const options = await resolveConfig(file)
    writeFileSync(file, await format(filled, {...options, filepath: file}))
    // eslint-disable-next-line no-console
    console.log(`Filled ${path.relative(root, file)} with ${version}`)
  }
}

if (import.meta.main) {
  await main()
}
