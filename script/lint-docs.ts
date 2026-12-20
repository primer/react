import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import glob from 'fast-glob'
import {compareDocsBaseline, getDocsDiagnosticKey, lintDocs, parseDocsBaseline, parseTypeInfo} from '@primer/doc-gen'
import type {AuthoredDocsFile} from '../packages/doc-gen/src/types.ts'

const {values} = parseArgs({
  options: {
    report: {type: 'boolean'},
    'update-baseline': {type: 'boolean'},
    'prune-baseline': {type: 'boolean'},
  },
})
if (values['update-baseline'] && values['prune-baseline']) {
  throw new Error('Choose either --update-baseline or --prune-baseline.')
}

const root = path.resolve(import.meta.dirname, '..')
const baselinePath = path.join(root, 'script/docgen-baseline.json')
const diagnostics = new Map<string, string>()

for (const file of glob.sync('packages/react/src/**/*.docs.json', {cwd: root}).sort()) {
  const absolutePath = path.join(root, file)
  const docs: AuthoredDocsFile = JSON.parse(fs.readFileSync(absolutePath, 'utf8'))
  const info = parseTypeInfo(
    path.dirname(absolutePath),
    docs.name,
    undefined,
    docs.subcomponents?.map(subcomponent => subcomponent.name),
  )
  for (const diagnostic of lintDocs(docs, info)) {
    diagnostics.set(getDocsDiagnosticKey(file, diagnostic), diagnostic.message)
  }
}

const current = [...diagnostics.keys()].sort()
const baseline = parseDocsBaseline(fs.readFileSync(baselinePath, 'utf8'))
const {added, stale} = compareDocsBaseline(current, baseline)

if (values['update-baseline'] || values['prune-baseline']) {
  const keys = values['update-baseline'] ? current : baseline.filter(key => diagnostics.has(key)).sort()
  fs.writeFileSync(baselinePath, `${JSON.stringify(keys, null, 2)}\n`)
}

for (const key of values.report ? current : added) {
  // eslint-disable-next-line no-console
  console.error(`${key}\n  ${diagnostics.get(key)}`)
}

if (!values['update-baseline']) {
  if (stale.length > 0 && !values['prune-baseline']) {
    // eslint-disable-next-line no-console
    console.error(
      `${stale.length} resolved docs lint exceptions. Run npm run lint:docs -- --prune-baseline to remove them.`,
    )
  }
  if (added.length > 0 || (stale.length > 0 && !values['prune-baseline'])) {
    process.exitCode = 1
  }
}

// eslint-disable-next-line no-console
console.log(`Docs lint: ${current.length} findings, ${added.length} new, ${stale.length} resolved.`)
