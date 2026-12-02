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
  writeFileSync(file, contents)
}

function verdicts(component) {
  const result = runChecks({component, repoRoot})
  return Object.fromEntries(result.checks.map(check => [check.id, check]))
}

beforeEach(() => {
  repoRoot = mkdtempSync(path.join(tmpdir(), 'component-api-checks-'))
  write('index.ts', "export * from './Widget'\nexport {Dialog} from './Dialog'\n")
})

afterEach(() => {
  rmSync(repoRoot, {recursive: true, force: true})
})

test('passes a leaf component that meets the deterministic checks', () => {
  write('Widget/index.ts', "export {Widget} from './Widget'\n")
  write(
    'Widget/Widget.tsx',
    'export const Widget = ({render, ...rest}: {render?: React.ReactElement}) => <div data-component="Widget" {...rest} />\n',
  )
  write('Widget/Widget.module.css', '@layer primer.components.Widget {\n  .Widget {}\n}\n')
  write('Widget/Widget.docs.json', JSON.stringify({name: 'Widget', subcomponents: []}))
  write('Widget/Widget.test.tsx', 'expect(screen.getByRole("button")).toMatchSnapshot()\n')

  const checks = verdicts('Widget')
  assert.equal(checks['STYLE-01'].verdict, 'PASS')
  assert.equal(checks['SELECTOR-01'].verdict, 'PASS')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'PASS')
  assert.equal(checks['WRAPPER-SAFE'].verdict, 'PASS')
  assert.equal(checks['EXPORT-01'].verdict, 'PASS')
  assert.equal(checks['PART-NAMES'].verdict, 'N/A')
  assert.equal(checks['PART-RENDER'].verdict, 'UNRESOLVED')
  assert.equal(checks['TYPE-01'].verdict, 'NOT MEASURED')
})

test('reports gaps for a composite with coupling, missing docs, and an old part name', () => {
  write(
    'Dialog/Dialog.tsx',
    [
      "import {Button} from '../Button'",
      'const Root = () => null',
      'const Header = () => <div data-component="Dialog.Header" />',
      'const CloseButton = () => <button data-component="Dialog.CloseButton" />',
      'function useParts(children) { return React.Children.map(children, child => child.type === Header) }',
      'export const Dialog = Object.assign(Root, {',
      '  /** The header. */',
      '  Header,',
      '  CloseButton,',
      '  Action: Button,',
      '  RootContext,',
      '})',
    ].join('\n'),
  )
  write('Dialog/Dialog.module.css', '.Dialog {}\n')
  write('Dialog/Dialog.docs.json', JSON.stringify({name: 'Dialog', subcomponents: [{name: 'Dialog.Header'}]}))
  write('Dialog/Dialog.test.tsx', 'const {container} = render(<Dialog />)\nexpect(container).toMatchSnapshot()\n')

  const result = runChecks({component: 'Dialog', repoRoot})
  assert.deepEqual(result.parts, [
    {name: 'Header', local: true},
    {name: 'CloseButton', local: true},
    {name: 'Action', local: false},
  ])
  const checks = Object.fromEntries(result.checks.map(check => [check.id, check]))
  assert.equal(checks['STYLE-01'].verdict, 'GAP')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'GAP')
  assert.equal(checks['WRAPPER-SAFE'].verdict, 'UNRESOLVED')
  assert.match(checks['WRAPPER-SAFE'].evidence, /Dialog\.tsx:5/)
  assert.equal(checks['PART-NAMES'].verdict, 'GAP')
  assert.match(checks['PART-NAMES'].evidence, /CloseButton → Close/)
  assert.equal(checks['PART-DOCS'].verdict, 'GAP')
  assert.match(checks['PART-DOCS'].evidence, /Dialog\.CloseButton, Dialog\.Action/)
  assert.equal(checks['PART-RENDER'].verdict, 'GAP')
  assert.equal(checks['SELECTOR-01'].verdict, 'PASS')
})

test('marks style and snapshot checks N/A without CSS or tests and flags missing exports', () => {
  write('Hidden/Hidden.tsx', 'export const Hidden = () => null\n')

  const checks = verdicts('Hidden')
  assert.equal(checks['STYLE-01'].verdict, 'N/A')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'N/A')
  assert.equal(checks['EXPORT-01'].verdict, 'GAP')
  assert.equal(checks['PART-DOCS'].verdict, 'GAP')
  assert.equal(checks['SELECTOR-01'].verdict, 'GAP')
})

test('emits one audit-shaped row per deterministic or assisted check', () => {
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  const result = runChecks({component: 'Widget', repoRoot})
  const ids = result.checks.map(check => check.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const check of result.checks) {
    assert.ok(['PASS', 'GAP', 'N/A', 'NOT MEASURED', 'UNRESOLVED'].includes(check.verdict))
    assert.ok(check.evidence)
    assert.ok(check.evidenceClass)
    if (check.verdict === 'N/A' || check.verdict === 'NOT MEASURED' || check.verdict === 'UNRESOLVED') {
      assert.ok(check.reason, `${check.id} needs a reason`)
    }
  }
})

test('throws for an unknown component', () => {
  assert.throws(() => runChecks({component: 'Missing', repoRoot}), /No component directory for Missing/)
})
