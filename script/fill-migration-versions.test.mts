import {expect, test} from 'vitest'
import {fillMigrationVersions} from './fill-migration-versions.mts'

test('replaces every Unreleased marker with the released version', () => {
  const source = [
    '| Version introduced | Entrypoint      |',
    '| :----------------- | :-------------- |',
    '| **Unreleased**     | `@primer/react` |',
    '| 38.48.0            | `@primer/react` |',
    '',
    'Before (before **Unreleased**):',
  ].join('\n')

  const filled = fillMigrationVersions(source, '38.50.0')

  expect(filled).not.toContain('Unreleased')
  expect(filled).toContain('| 38.50.0     | `@primer/react` |')
  expect(filled).toContain('Before (before 38.50.0):')
  expect(filled).toContain('| 38.48.0            |')
})

test('leaves plain mentions of the word unreleased alone', () => {
  const source = 'Unreleased changes are not published yet.'

  expect(fillMigrationVersions(source, '38.50.0')).toBe(source)
})
