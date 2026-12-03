import assert from 'node:assert/strict'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {afterEach, beforeEach, test} from 'node:test'
import {
  docGenVsRuntime,
  docsMismatches,
  namingSummary,
  positionalCallbacks,
  runChecks,
} from './component-api-checks.mjs'

let repoRoot

function write(relative, contents) {
  const file = path.join(repoRoot, 'packages/react/src', relative)
  mkdirSync(path.dirname(file), {recursive: true})
  writeFileSync(file, typeof contents === 'string' ? contents : JSON.stringify(contents))
}

// A Vitest JSON report with the inventory and harness results in test meta.
function report(inventory, harness = []) {
  const assertionResults = [
    {meta: {componentApiInventory: inventory}},
    ...harness.map(entry => ({meta: {componentApiHarness: entry}})),
  ]
  return {testResults: [{assertionResults}]}
}

// A doc-gen record as runDocGen writes it.
function docGenRecord(name, {parts = [], props = {}, docsParts = parts, ...rest} = {}) {
  return {
    name,
    file: `packages/react/src/${name}/${name}.docs.json`,
    entry: 'main',
    parts,
    props,
    docsParts,
    propDifferences: [],
    ...rest,
  }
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
  write('Widget/Widget.docs.json', {name: 'Widget', props: [{name: 'render', type: 'ReactElement'}]})
  write('Widget/Widget.test.tsx', 'expect(screen.getByRole("button")).toMatchSnapshot()\n')

  const checks = await rows('Widget', undefined, {exports: {main: ['Widget']}, components: []})
  assert.equal(checks['STYLE-01'].verdict, 'PASS')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'PASS')
  assert.equal(checks['WRAPPER-SAFE'].verdict, 'PASS')
  assert.equal(checks['EXPORT-01'].verdict, 'PASS')
  assert.equal(checks['PART-NAMES'].verdict, 'N/A')
  assert.equal(checks['PART-RENDER'].verdict, 'UNRESOLVED')
  assert.equal(checks['TYPE-01'].verdict, 'NOT MEASURED')
  assert.equal(checks['SELECTOR-01'].verdict, 'NOT MEASURED')
})

test('reads parts and props from doc-gen and compares them with docs.json', async () => {
  write('Dialog/Dialog.tsx', 'const parts = React.Children.map(children, child => child.type === Header)\n')
  write('Dialog/Dialog.module.css', '.Dialog {}\n')
  write('Dialog/Dialog.docs.json', {
    name: 'Dialog',
    subcomponents: [{name: 'Dialog.Header', props: [{name: 'sx'}]}, {name: 'DialogButtonProps'}],
  })
  write('Dialog/Dialog.test.tsx', 'const {container} = render(<Dialog />)\nexpect(container).toMatchSnapshot()\n')
  const inventory = {Dialog: {entries: ['main'], parts: [{name: 'Divider', sharedWith: 'ActionList.Divider'}]}}
  const docGen = {
    exports: {main: ['Dialog']},
    components: [
      docGenRecord('Dialog', {
        parts: ['Header', 'CloseButton', 'Divider'],
        props: {'Dialog.Header': [{name: 'title', type: 'string'}]},
        propDifferences: [{entry: 'Dialog.Header', prop: 'title', issues: ['missingInDocs']}],
      }),
      docGenRecord('Card', {parts: ['Header']}),
    ],
  }

  const result = await check('Dialog', {harnessReport: report(inventory), docGen})
  assert.equal(result.partsSource, 'doc-gen')
  assert.deepEqual(result.parts[2], {name: 'Divider'})
  const checks = Object.fromEntries(result.checks.map(check => [check.id, check]))
  assert.equal(checks['STYLE-01'].verdict, 'GAP')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'GAP')
  assert.equal(checks['WRAPPER-SAFE'].verdict, 'UNRESOLVED')
  assert.match(checks['WRAPPER-SAFE'].evidence, /Dialog\.tsx:1/)
  assert.equal(checks['PART-DOCS'].verdict, 'GAP')
  assert.match(checks['PART-DOCS'].evidence, /Dialog\.CloseButton, Dialog\.Divider\.$/)
  assert.equal(checks['EXPORT-01'].verdict, 'PASS')
  write('Dialog/Dialog.docs.json', {
    name: 'Dialog',
    subcomponents: [
      {name: 'Dialog.Header', props: [{name: 'sx'}]},
      {name: 'Dialog.CloseButton'},
      {name: 'Dialog.Divider'},
    ],
  })
  const documented = (await rows('Dialog', report(inventory), docGen))['PART-DOCS']
  assert.equal(documented.verdict, 'UNRESOLVED')
  assert.match(documented.evidence, /doc-gen: 1 prop differ from TypeScript \(Dialog\.Header\.title\)/)
  assert.equal(checks['PART-NAMES'].verdict, 'UNRESOLVED')
  assert.match(checks['PART-NAMES'].evidence, /`Header` \(also Card\), `CloseButton` \(only here\)/)
  assert.equal(checks['PART-RENDER'].verdict, 'GAP')
  assert.equal(checks['API-01'].verdict, 'GAP')
  assert.match(checks['API-01'].evidence, /Dialog\.Header\.sx/)
})

test('falls back to docs.json parts and flags missing exports', async () => {
  write('Hidden/Hidden.tsx', 'export const Hidden = () => null\n')
  write('Hidden/Hidden.docs.json', {name: 'Hidden', subcomponents: [{name: 'Hidden.Item'}]})

  const noDocGen = await check('Hidden')
  assert.equal(noDocGen.partsSource, 'docs.json')
  assert.deepEqual(noDocGen.parts, [{name: 'Item'}])
  const checks = await rows('Hidden', report({Hidden: {entries: ['main'], parts: []}}), {
    exports: {main: ['Other']},
    components: [],
  })
  assert.equal(checks['STYLE-01'].verdict, 'N/A')
  assert.equal(checks['SNAPSHOT-01'].verdict, 'N/A')
  assert.equal(checks['EXPORT-01'].verdict, 'GAP')
  assert.equal((await rows('Hidden'))['EXPORT-01'].verdict, 'NOT MEASURED')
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

test('reports structure, warnings and live regions', async () => {
  write('Widget/Widget.tsx', 'warning(true, \'bad\')\nexport const Widget = () => <div aria-live="polite" />\n')
  write('experimental/Panel/Panel.tsx', 'export const Panel = () => null\n')
  const widget = await rows('Widget')
  assert.equal(widget['STRUCTURE-01'].verdict, 'PASS')
  assert.equal(widget['WARN-01'].verdict, 'PASS')
  assert.equal(widget['LIVE-01'].verdict, 'UNRESOLVED')
  assert.match(widget['LIVE-01'].evidence, /Widget\.tsx:2/)
  assert.equal(widget['RESP-01'].verdict, 'N/A')
  assert.equal(widget['CUSTOM-ELEMENT-01'].verdict, 'N/A')
  assert.equal((await rows('Panel'))['STRUCTURE-01'].verdict, 'PASS')
})

test('CHILD-01 lists content props for review', async () => {
  const props = [
    {name: 'children', type: 'React.ReactNode'},
    {name: 'title', type: 'React.ReactNode'},
  ]
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  write('Widget/Widget.docs.json', {name: 'Widget', props: props.slice(0, 1)})
  assert.equal((await rows('Widget'))['CHILD-01'].verdict, 'PASS')
  write('Widget/Widget.docs.json', {name: 'Widget', props})
  const child = (await rows('Widget'))['CHILD-01']
  assert.equal(child.verdict, 'UNRESOLVED')
  assert.match(child.evidence, /Widget\.title/)
})

test('NAMES-DEFAULTS applies the naming guide and lists peer differences', async () => {
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  const peers = {
    components: [
      docGenRecord('Dialog', {
        props: {
          Dialog: [
            {name: 'open', type: 'boolean'},
            {name: 'onOpenChange', type: '(open: boolean) => void'},
          ],
        },
      }),
    ],
  }

  write('Widget/Widget.docs.json', {
    name: 'Widget',
    props: [{name: 'size', type: '"small" | "medium"', defaultValue: "'medium'"}],
  })
  assert.equal((await rows('Widget', undefined, peers))['NAMES-DEFAULTS'].verdict, 'PASS')

  write('Widget/Widget.docs.json', {
    name: 'Widget',
    props: [
      {name: 'size', type: "'small' | 'normal'"},
      {name: 'isOpen', type: 'boolean'},
    ],
  })
  const gap = (await rows('Widget', undefined, peers))['NAMES-DEFAULTS']
  assert.equal(gap.verdict, 'GAP')
  assert.match(gap.evidence, /'normal' outside the size scale/)
  assert.match(gap.evidence, /`is` prefix/)

  // Callback shape belongs to STATE-CALLBACK.
  write('Widget/Widget.docs.json', {
    name: 'Widget',
    props: [{name: 'onOpenChange', type: '(open: boolean, reason: string) => void'}],
  })
  assert.equal((await rows('Widget', undefined, peers))['NAMES-DEFAULTS'].verdict, 'PASS')

  write('Widget/Widget.docs.json', {name: 'Widget', props: [{name: 'open', type: "'open' | 'closed'"}]})
  const review = (await rows('Widget', undefined, peers))['NAMES-DEFAULTS']
  assert.equal(review.verdict, 'UNRESOLVED')
  assert.match(review.evidence, /other components use `boolean`/)
})

test('maps harness results to check rows', async () => {
  write('Widget/Widget.tsx', 'export const Widget = () => null\n')
  write('Widget/Widget.docs.json', {
    name: 'Widget',
    props: [{name: 'as'}],
    subcomponents: [{name: 'Widget.Item', props: [{name: 'as'}]}, {name: 'Widget.Footer'}, {name: 'Widget.Anchor'}],
  })
  const inventory = {Widget: {entries: ['main'], parts: [{name: 'Item'}, {name: 'Footer'}, {name: 'Anchor'}]}}
  const result = (check, verdict, detail = check) => ({check, verdict, detail})
  const harness = [
    {
      component: 'Widget',
      part: 'Widget',
      results: [result('MERGE-REF', 'n/a', 'renders no element'), result('PART-AS', 'pass')],
    },
    {
      component: 'Widget',
      part: 'Widget.Item',
      results: [
        result('MERGE-CLASS', 'pass'),
        result('MERGE-REF', 'fail', 'drops ref'),
        result('MERGE-HANDLER', 'pass'),
        result('MERGE-HANDLER-ORDER', 'not observed'),
        result('SELECTOR-01', 'pass'),
        result('ACCESS-01', 'pass'),
        result('PART-AS', 'pass'),
      ],
    },
    {
      component: 'Widget',
      part: 'Widget.Footer',
      results: [
        result('MERGE-CLASS', 'pass'),
        result('MERGE-HANDLER', 'pass'),
        result('SELECTOR-01', 'not rendered', 'not in the story'),
      ],
    },
    {
      component: 'Widget',
      part: 'Widget.Anchor',
      results: [result('MERGE-CLASS', 'n/a', 'renders no element of its own')],
    },
    {component: 'Other', part: 'Other', results: [result('MERGE-CLASS', 'fail')]},
  ]
  const checks = await rows('Widget', report(inventory, harness))
  assert.equal(checks['MERGE-CLASS'].verdict, 'PASS')
  assert.equal(checks['MERGE-REF'].verdict, 'GAP')
  assert.match(checks['MERGE-REF'].evidence, /Widget\.Item drops ref/)
  assert.equal(checks['MERGE-HANDLER'].verdict, 'PASS')
  assert.equal(checks['MERGE-HANDLER-ORDER'].verdict, 'NOT MEASURED')
  assert.equal(checks['SELECTOR-01'].verdict, 'UNRESOLVED')
  assert.match(checks['SELECTOR-01'].evidence, /Widget\.Footer not in the story/)
  assert.equal(checks['ACCESS-01'].verdict, 'UNRESOLVED')
  assert.match(checks['ACCESS-01'].reason, /keyboard and focus/)
  assert.match(checks['API-01'].evidence, /root renders no element/)
  assert.equal(checks['PART-AS'].verdict, 'UNRESOLVED')
  assert.match(checks['PART-AS'].evidence, /No `as` prop on Widget\.Footer, Widget\.Anchor/)
  assert.equal(checks['PARTS-STORY'].verdict, 'GAP')
  assert.match(checks['PARTS-STORY'].evidence, /renders Widget\.Footer\. Fix: add a `Default \(With Parts\)` story/)
  assert.equal((await rows('Widget', report(inventory, harness.slice(0, 2))))['PARTS-STORY'].verdict, 'PASS')
  assert.equal((await rows('Widget', report(inventory)))['PARTS-STORY'].verdict, 'NOT MEASURED')

  harness[1].results[3] = result('MERGE-HANDLER-ORDER', 'fail')
  assert.equal((await rows('Widget', report(inventory, harness)))['MERGE-HANDLER-ORDER'].verdict, 'GAP')

  harness[1].results[6] = result('PART-AS', 'fail', 'loses its ref')
  assert.equal((await rows('Widget', report(inventory, harness)))['PART-AS'].verdict, 'GAP')
})

test('summarizes part names across components', () => {
  const summary = namingSummary({
    components: [
      docGenRecord('Dialog', {parts: ['Header', 'CloseButton']}),
      docGenRecord('Card', {parts: ['Header']}),
      {name: 'Broken', error: 'no source'},
    ],
  })
  assert.deepEqual(summary, {partNames: 2, singleUse: 1, singleUseNames: ['CloseButton']})
})

test('lists docs.json mismatches and prop differences from doc-gen', () => {
  const docGen = {
    components: [
      docGenRecord('Widget', {
        parts: ['Item', 'Title', 'Shared'],
        docsParts: ['Item', 'Gone'],
        propDifferences: [
          {entry: 'Widget', prop: 'size', issues: ['mismatchedType', 'missingJSDoc']},
          {entry: 'Widget.Item', prop: 'as', issues: ['missingInDocs'], inherited: true},
          {entry: 'Widget.Item', prop: 'href', issues: ['missingInDocs']},
        ],
        derivedProps: {Widget: 1, 'Widget.Item': 0},
      }),
      docGenRecord('Widget', {
        file: 'packages/react/src/deprecated/Widget/Widget.docs.json',
        entry: 'deprecated',
        propDifferences: [{entry: 'Widget.Item', prop: 'variant', issues: ['missingInTS']}],
      }),
      docGenRecord('Card', {parts: ['Body']}),
      {name: 'Broken', file: 'packages/react/src/Broken/Broken.docs.json', error: 'no source'},
    ],
  }
  const {propsByComponent, topPropComponents, ...summary} = docsMismatches(docGen)
  const kinds = {
    missingInDocs: 0,
    missingInTS: 0,
    mismatchedType: 0,
    mismatchedRequired: 0,
    mismatchedDefaultValue: 0,
    missingJSDoc: 0,
    inherited: 0,
  }
  assert.deepEqual(
    propsByComponent.map(({component, files, total, derived, parts}) => ({component, files, total, derived, parts})),
    [
      {
        component: 'Widget',
        files: ['packages/react/src/Widget/Widget.docs.json', 'packages/react/src/deprecated/Widget/Widget.docs.json'],
        total: 3,
        derived: 1,
        parts: [
          {
            entry: 'Widget',
            file: 'packages/react/src/Widget/Widget.docs.json',
            importEntry: 'main',
            total: 1,
            ...kinds,
            mismatchedType: 1,
            missingJSDoc: 1,
            derived: 1,
          },
          {
            entry: 'Widget.Item',
            file: 'packages/react/src/deprecated/Widget/Widget.docs.json',
            importEntry: 'deprecated',
            total: 1,
            ...kinds,
            missingInTS: 1,
            derived: 0,
          },
          {
            entry: 'Widget.Item',
            file: 'packages/react/src/Widget/Widget.docs.json',
            importEntry: 'main',
            total: 1,
            ...kinds,
            missingInDocs: 1,
            inherited: 1,
            derived: 0,
          },
        ],
      },
      {component: 'Card', files: ['packages/react/src/Card/Card.docs.json'], total: 0, derived: 0, parts: []},
    ],
  )
  assert.deepEqual(
    topPropComponents.map(item => [item.component, item.total]),
    [
      ['Widget', 3],
      ['Card', 0],
    ],
  )
  assert.deepEqual(summary, {
    count: 3,
    propDifferences: 3,
    inherited: 1,
    propKinds: {mismatchedType: 1, missingJSDoc: 1, missingInDocs: 1, missingInTS: 1},
    components: [
      {
        component: 'Widget',
        file: 'packages/react/src/Widget/Widget.docs.json',
        importPath: undefined,
        status: undefined,
        inCodeNotDocs: ['Widget.Title', 'Widget.Shared'],
        inDocsNotCode: ['Widget.Gone'],
      },
    ],
    errors: [{name: 'Broken', file: 'packages/react/src/Broken/Broken.docs.json', error: 'no source'}],
  })
})

test('cross-checks doc-gen parts with the export at each docs importPath', () => {
  const docGen = {
    components: [
      docGenRecord('Widget', {parts: ['Item', 'Typed']}),
      docGenRecord('Widget', {entry: 'deprecated', parts: ['Old']}),
      docGenRecord('Gadget', {entry: 'experimental'}),
    ],
  }
  const inventory = {
    Widget: {
      entries: ['main'],
      parts: [{name: 'Item'}, {name: 'Runtime'}],
      alternates: {deprecated: {parts: [{name: 'Old'}]}},
    },
    Gadget: {entries: ['main'], parts: []},
    Card: {entries: ['main'], parts: [{name: 'Body'}]},
  }
  assert.deepEqual(docGenVsRuntime(docGen, inventory), {
    count: 2,
    components: [
      {
        component: 'Widget',
        entry: 'main',
        file: 'packages/react/src/Widget/Widget.docs.json',
        onlyDocGen: ['Typed'],
        onlyRuntime: ['Runtime'],
      },
    ],
    unmatchedDocs: [
      {name: 'Gadget', file: 'packages/react/src/Gadget/Gadget.docs.json', importPath: undefined, status: undefined},
    ],
    noDocsFile: [{component: 'Card', entry: 'main', parts: ['Body']}],
  })
})

test('throws for an unknown component', async () => {
  await assert.rejects(check('Missing'), /No component directory for Missing/)
})

test('lists state callbacks whose first argument is not one object', () => {
  const props = {
    Menu: [
      {name: 'onOpenChange', type: '(open: boolean) => void'},
      {name: 'onSelectedChange', type: '({ selected }: { selected: string; }) => void'},
      {name: 'onChange', type: '(event: React.ChangeEvent<HTMLInputElement>) => void'},
      {name: 'onClose', type: '() => void'},
      {name: 'onSelect', type: '(item: string) => void'},
    ],
    'Menu.Input': [
      {name: 'onValueChange', type: '(value: string, event: React.ChangeEvent<HTMLInputElement>) => void'},
    ],
    'Menu.Item': [{name: 'onExpandedChange', type: '(expanded: boolean,\n  event: Event) => void'}],
  }
  const found = positionalCallbacks({components: [{name: 'Menu', props}]})
  assert.deepEqual(
    found.map(item => `${item.part}.${item.prop}`),
    ['Menu.Input.onValueChange', 'Menu.Item.onExpandedChange', 'Menu.onOpenChange'],
  )
})
