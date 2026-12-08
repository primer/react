import {readFileSync} from 'node:fs'
import path from 'node:path'
import glob from 'fast-glob'
import {inspectStory} from './lint-storybook.mts'

const patterns = process.argv.slice(2)
const files = new Map<string, string>()
for (const pattern of patterns.length ? patterns : ['packages/react/src/**/*.stories.{js,jsx,ts,tsx}']) {
  const matches = glob.sync(pattern, {onlyFiles: true})
  if (!matches.length) {
    process.stderr.write(`No story files matched: ${pattern}\n`)
    process.exitCode = 1
  }
  for (const filename of matches) {
    const absolute = path.resolve(filename)
    if (!files.has(absolute)) files.set(absolute, filename)
  }
}

if (!process.exitCode) {
  const migrated: string[] = []
  const notMigrated: Array<{filename: string; errors: string[]}> = []
  const excluded: string[] = []
  for (const filename of [...files.values()].sort()) {
    const errors = inspectStory(filename, readFileSync(filename, 'utf8'))
    if (!errors) excluded.push(filename)
    else if (errors.length) notMigrated.push({filename, errors})
    else migrated.push(filename)
  }

  const total = migrated.length + notMigrated.length
  const escape = (value: string) => value.replaceAll('|', '\\|').replaceAll('\n', ' ')
  const lines = [
    '# Storybook conventions migration',
    '',
    `Migrated: ${migrated.length} of ${total} in-scope files (${total ? Math.floor((migrated.length / total) * 100) : 0}%).`,
    `Excluded: ${excluded.length} files in the Behaviors, Hooks, and Octicons namespaces.`,
    '',
    'Status reflects static lint checks; controls that cannot be verified statically may need manual review.',
    '',
    `## Not migrated (${notMigrated.length})`,
    '',
    '| File | Findings |',
    '| :--- | :------- |',
    ...notMigrated.map(({filename, errors}) => `| \`${escape(filename)}\` | ${errors.map(escape).join('; ')} |`),
    '',
    `## Migrated (${migrated.length})`,
    '',
    ...migrated.map(filename => `- \`${escape(filename)}\``),
    '',
    `## Excluded (${excluded.length})`,
    '',
    ...excluded.map(filename => `- \`${escape(filename)}\``),
  ]
  process.stdout.write(`${lines.join('\n')}\n`)
}
