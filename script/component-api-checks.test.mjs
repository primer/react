import assert from 'node:assert/strict'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {afterEach, beforeEach, test} from 'node:test'
import {runChecks} from './component-api-checks.mjs'

let repoRoot

function write(relative, contents) {
  const file = path.join(repoRoot, 'packages/react/src', relative)
  mkdirSync(path.dirname(file), {recursive: true})
  writeFileSync(file, typeof contents === 'string' ? contents : JSON.stringify(contents))
}

const noDocGen = {components: []}

function check(component, {harnessReport, docGen = noDocGen} = {}) {
  return runChecks({component, repoRoot, harnessReport, docGen})
}

async function rows(component, harnessReport, docGen) {
  const result = await check(component, {harnessReport, docGen})
  return Object.fromEntries(result.checks.map(check => [check.id, check]))
}

beforeEach(() => {
  repoRoot = mkdtempSync(path.join(tmpdir(), 'component-api-checks-'))
})

afterEach(() => {
  rmSync(repoRoot, {recursive: true, force: true})
})

test('passes a leaf component that meets the deterministic checks', async () => {
  write('Widget/Widget.tsx', 'export const Widget = () => <div />\n')
  write('Widget/Widget.module.css', '@layer primer.components.Widget {\n  .Widget {}\n}\n')
  write('Widget/Widget.test.tsx', 'expect(screen.getByRole("button")).toMatchSnapshot()\n')

  const checks = await rows('Widget', undefined, {exports: {main: ['Widget']}, components: []})
  assert.equal(checks['STYLE-01'].verdict, 'PASS')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'PASS')
  assert.equal(checks['WRAPPER-SAFE'].verdict, 'PASS')
  assert.equal(checks['EXPORT-01'].verdict, 'PASS')
  assert.equal(checks['TYPE-01'].verdict, 'NOT MEASURED')
})

test('emits one audit-shaped row per deterministic or assisted check', async () => {
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  const result = await check('Widget')
  const all = result.checks
  const ids = all.map(check => check.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const check of all) {
    assert.ok(['PASS', 'GAP', 'N/A', 'NOT MEASURED', 'UNRESOLVED'].includes(check.verdict))
    assert.ok(check.evidence)
    if (['N/A', 'NOT MEASURED', 'UNRESOLVED'].includes(check.verdict))
      assert.ok(check.reason, `${check.id} needs a reason`)
  }
})

test('allows slot lookups and flags direct child mapping for review', async () => {
  write('Widget/Widget.tsx', 'const slots = useSlots(children, {icon: Icon})\n')
  assert.equal((await rows('Widget'))['WRAPPER-SAFE'].verdict, 'PASS')
  write('Widget/Widget.tsx', 'const items = React.Children.map(children, child => child)\n')
  assert.equal((await rows('Widget'))['WRAPPER-SAFE'].verdict, 'UNRESOLVED')
})

test('reports component structure', async () => {
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  write('experimental/Panel/Panel.tsx', 'export const Panel = () => null\n')
  const widget = await rows('Widget')
  assert.equal(widget['STRUCTURE-01'].verdict, 'PASS')
  assert.equal((await rows('Panel'))['STRUCTURE-01'].verdict, 'PASS')
})

test('throws for an unknown component', async () => {
  await assert.rejects(check('Missing'), /No component directory for Missing/)
})
