/// <reference types="vite/client" />
import {afterEach, describe, expect, it, vi} from 'vitest'
import {getRoles, render, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, {createRef, isValidElement, type ReactElement, type ReactNode} from 'react'
import {isStory, storyNameFromExport, toId} from 'storybook/internal/csf'
// eslint-disable-next-line import/no-namespace
import * as main from '../index'
// eslint-disable-next-line import/no-namespace
import * as experimental from '../experimental'
// eslint-disable-next-line import/no-namespace
import * as next from '../next'
// eslint-disable-next-line import/no-namespace
import * as deprecated from '../deprecated'

// Component API grader harness for the MERGE-*, SELECTOR-01, ACCESS-01 and PART-AS checks.
// For each component it renders the Default story listed in docs.json, adds consumer props to
// the root and each part docs.json lists, and grades parts from a `Default (With Parts)` story when the
// component has one, and records what happened in the test's meta. The grader reads the
// results from the Vitest JSON report, so the tests pass whatever the component does.
// Set VITE_COMPONENT_API_HARNESS to a comma-separated list of component names or scorecard IDs.

type HarnessResult = {
  check: string
  verdict: 'pass' | 'fail' | 'n/a' | 'not rendered' | 'not observed' | 'unresolved'
  detail: string
}

declare module 'vitest' {
  interface TaskMeta {
    componentApiHarness?: {component: string; part: string; results: HarnessResult[]}
  }
}

type DocsProp = {name: string}
type Docs = {
  id?: string
  name: string
  status?: string
  importPath?: string
  stories?: Array<{id: string}>
  props?: DocsProp[]
  subcomponents?: Array<{name: string; props?: DocsProp[]}>
}
type Play = (context: object) => Promise<void> | void
type Story = (((args: object, context: object) => ReactNode) | {render?: Story; args?: object}) & {play?: Play}
type StoryMeta = {title: string; args?: object; render?: Story; play?: Play}
type StoryModule = Record<string, unknown> & {default?: StoryMeta}

const docsFiles = import.meta.glob<Docs>('../**/*.docs.json', {eager: true, import: 'default'})
const storyFiles = import.meta.glob<StoryModule>('../**/*.stories.tsx')
const requested = String(import.meta.env.VITE_COMPONENT_API_HARNESS || 'Button,ActionMenu')
  .split(',')
  .map(name => name.trim())
  .filter(Boolean)
const entries: Array<Record<string, unknown>> = [main, experimental, next, deprecated]
const entryPoints: Record<string, Record<string, unknown>> = {
  '@primer/react': main,
  '@primer/react/experimental': experimental,
  '@primer/react/next': next,
  '@primer/react/deprecated': deprecated,
}

function resolveComponent(component: string, files: Record<string, Docs> = docsFiles) {
  const all = Object.keys(files)
    .sort()
    .map(file => [file, files[file]] as const)
  const matches = all.filter(([, docs]) => docs.name === component)
  const docsEntry =
    matches.find(([, docs]) => docs.status !== 'deprecated') ??
    matches.at(0) ??
    all.find(([, docs]) => docs.id === component && docs.status !== 'deprecated')
  const docs = docsEntry?.[1]
  const name = docs?.name ?? component
  const entry = docs?.importPath ? entryPoints[docs.importPath] : undefined
  const value = (entry ?? entries.find(exports => name in exports))?.[name]
  return {docsEntry, value: value as Record<string, unknown> | undefined}
}
const isComponent = (value: unknown) =>
  typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value)

// ARIA roles that require an accessible name.
const namedRoles = new Set([
  'alertdialog',
  'button',
  'checkbox',
  'combobox',
  'dialog',
  'grid',
  'heading',
  'img',
  'link',
  'listbox',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'radiogroup',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'table',
  'textbox',
  'tree',
  'treegrid',
  'treeitem',
])
const idReferences = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-activedescendant', 'aria-owns']

type Runner = {
  label: string
  // Calls the story function inline, so its hooks run in the caller. The hook name keeps React
  // Compiler from caching the result and skipping those hooks on later renders.
  useStory: () => ReactNode
  play?: (canvasElement: HTMLElement) => Promise<void>
}
type Target = {name: string; type: unknown; documentsAs: boolean; story: Runner}
type StoryCase = {component: string; targets: Target[]}

async function findStory(dir: string, id: string) {
  for (const [file, load] of Object.entries(storyFiles)) {
    if (!file.startsWith(dir)) continue
    const module = await load()
    for (const [exportName, story] of Object.entries(module)) {
      const factoryStory = isStory(story) ? story : null
      const meta = factoryStory ? factoryStory.meta.input : module.default
      if (exportName === 'default' || !meta?.title || toId(meta.title, storyNameFromExport(exportName)) !== id) {
        continue
      }
      return {story: (factoryStory ? factoryStory.input : story) as Story, meta: meta as StoryMeta}
    }
  }
  return null
}

// The Default story grades the root. Parts use `Default (With Parts)` (export `DefaultWithParts`)
// when it exists, so Default can keep showing the configured API.
async function findStories(docsPath: string, docs: Docs) {
  const id = docs.stories?.find(story => story.id.endsWith('--default'))?.id
  if (!id) return {error: `${docs.name}.docs.json lists no Default story`}
  const dir = docsPath.slice(0, docsPath.lastIndexOf('/') + 1)
  const root = await findStory(dir, id)
  if (!root) return {error: `No story module exports ${id}`}
  const parts = await findStory(dir, id.replace(/--default$/, '--default-with-parts'))
  return {
    root: storyRunner('Default', root.story, root.meta),
    parts: parts ? storyRunner('Default (With Parts)', parts.story, parts.meta) : undefined,
  }
}

// The story's render and play functions. Play gets the context fields Primer's stories use.
function storyRunner(label: string, story: Story, meta: StoryMeta): Runner {
  const fn = typeof story === 'function' ? story : (story.render ?? meta.render)
  const args = {...meta.args, ...(typeof story === 'function' ? {} : story.args)}
  if (typeof fn !== 'function') throw new Error(`The ${label} story has no render function`)
  const play = story.play ?? meta.play
  return {
    label,
    useStory: () => fn(args, {args}),
    play: play
      ? async canvasElement => {
          const step = async (_label: string, run: () => Promise<void> | void) => run()
          await play({canvasElement, canvas: within(canvasElement), userEvent: userEvent.setup(), args, step})
        }
      : undefined,
  }
}

// An error case names its root by the docs name, as a loaded case does, so the grader doesn't read it as a part.
type ErrorCase = {component: string; name: string; error: string}

async function loadCases(names = requested, files = docsFiles): Promise<Array<StoryCase | ErrorCase>> {
  return Promise.all(
    names.map(async component => {
      const {docsEntry, value} = resolveComponent(component, files)
      const name = docsEntry?.[1].name ?? component
      if (!docsEntry || !value) return {component, name, error: `${component} has no docs.json or export`}
      const found = await findStories(...docsEntry)
      if ('error' in found) return {component, name, error: found.error!}
      const partStory = found.parts ?? found.root
      const docs = docsEntry[1]
      const documentsAs = (props?: DocsProp[]) => props?.some(prop => prop.name === 'as') ?? false
      const targets: Target[] = [
        {name: docs.name, type: value, documentsAs: documentsAs(docs.props), story: found.root},
      ]
      for (const part of docs.subcomponents ?? []) {
        const type = value[part.name.slice(docs.name.length + 1)]
        if (!part.name.startsWith(`${docs.name}.`) || !isComponent(type)) continue
        targets.push({name: part.name, type, documentsAs: documentsAs(part.props), story: partStory})
      }
      return {component, targets}
    }),
  )
}

// Adds props to the first element of the target type in the story's tree, so a shared ref and
// marker point at one instance, and marks its first child so the harness can tell when the target
// renders no element of its own.
function inject(node: ReactNode, type: unknown, props: object, found: {count: number}): ReactNode {
  if (!isValidElement(node)) return node
  const element = node as ReactElement<{children?: ReactNode}>
  const isTarget = element.type === type && found.count === 0
  if (isTarget) found.count++
  let marked = false
  const children = React.Children.map(element.props.children, child => {
    if (isTarget && !marked && isValidElement(child)) {
      marked = true
      return React.cloneElement(child as ReactElement, {'data-probe-child': ''})
    }
    return inject(child, type, props, found)
  })
  return React.cloneElement(element, isTarget ? props : {}, ...(children ?? []))
}

// Renders the story with consumer props on the target and runs its play function. Without a
// play function, opens a collapsed trigger when the target is not on screen.
async function renderWith(target: Target, props: object) {
  const {story} = target
  const found = {count: 0}
  const record = (count: number) => {
    found.count = Math.max(found.count, count)
  }
  function Probe() {
    // Each render injects again, so a state update in the story keeps the consumer props.
    const seen = {count: 0}
    const tree = inject(story.useStory(), target.type, {...props, 'data-probe': 'consumer'}, seen)
    record(seen.count)
    return <>{tree}</>
  }
  const result = render(<Probe />)
  const query = () => result.baseElement.querySelector<HTMLElement>('[data-probe="consumer"]')
  let opened = ''
  if (story.play) {
    await story.play(result.container)
    opened = ' after the play function'
  } else if (!query() && found.count > 0) {
    const trigger = result.baseElement.querySelector<HTMLElement>('[aria-haspopup]:not([aria-expanded="true"])')
    if (trigger) {
      await userEvent.click(trigger)
      opened = ` after clicking \`${trigger.getAttribute('data-component') ?? trigger.tagName.toLowerCase()}\``
    }
  }
  return {element: query(), rendered: found.count > 0, opened, baseElement: result.baseElement, unmount: result.unmount}
}

type Fiber = {type: unknown; elementType: unknown; memoizedProps?: Record<string, unknown> | null; return: Fiber | null}
function reactInternal<T>(node: Element, prefix: string) {
  const key = Object.keys(node).find(name => name.startsWith(prefix))
  return key ? ((node as unknown as Record<string, T>)[key] ?? null) : null
}

// Walks React's tree from the target's marked child up to the target. Returns whether the target
// renders an element of its own around that child, or null when the target is not found.
function rendersOwnElement(child: Element, type: unknown) {
  let fiber = reactInternal<Fiber>(child, '__reactFiber$')
  let sawElement = false
  while (fiber) {
    if (fiber.type === type || fiber.elementType === type) return sawElement
    if (fiber.memoizedProps?.['data-probe-child'] !== undefined) sawElement = false
    else if (typeof fiber.type === 'string') sawElement = true
    fiber = fiber.return
  }
  return null
}

function roleOf(element: HTMLElement) {
  const roles = getRoles(element.parentElement ?? element) as Record<string, HTMLElement[]>
  for (const node of [element, ...Array.from(element.querySelectorAll<HTMLElement>('*'))]) {
    const role = Object.keys(roles).find(
      name => roles[name].includes(node) && !['generic', 'presentation', 'none'].includes(name),
    )
    if (role) return {role, node}
  }
  return null
}

function accessibility(element: HTMLElement, baseElement: HTMLElement): HarnessResult {
  for (const node of [element, ...Array.from(element.querySelectorAll<HTMLElement>('*'))]) {
    for (const attribute of idReferences) {
      for (const id of node.getAttribute(attribute)?.split(/\s+/).filter(Boolean) ?? []) {
        if (!document.getElementById(id))
          return {check: 'ACCESS-01', verdict: 'fail', detail: `\`${attribute}="${id}"\` does not resolve`}
      }
    }
  }
  const found = roleOf(element)
  // A closed overlay shows no role until it opens, so the check is not measured rather than N/A.
  if (!found) return {check: 'ACCESS-01', verdict: 'not observed', detail: 'exposes no role the harness can see'}
  if (!namedRoles.has(found.role))
    return {check: 'ACCESS-01', verdict: 'pass', detail: `exposes \`${found.role}\`; ID references resolve`}
  const named = within(baseElement).queryAllByRole(found.role, {name: /\S/}).includes(found.node)
  return named
    ? {check: 'ACCESS-01', verdict: 'pass', detail: `exposes a named \`${found.role}\`; ID references resolve`}
    : {check: 'ACCESS-01', verdict: 'fail', detail: `exposes \`${found.role}\` with no accessible name`}
}

// `ownClasses` are the classes the target renders without consumer props. A part with none, such as
// a trigger, only needs to keep the consumer class.
function mergeClass(element: HTMLElement, ownClasses: string[] | null): HarnessResult {
  const classes = Array.from(element.classList)
  if (!classes.includes('consumer-class'))
    return {check: 'MERGE-CLASS', verdict: 'fail', detail: `class is \`${element.className}\``}
  if (ownClasses?.length === 0)
    return {check: 'MERGE-CLASS', verdict: 'pass', detail: 'keeps the consumer class and has no Primer class'}
  return classes.some(name => name !== 'consumer-class')
    ? {check: 'MERGE-CLASS', verdict: 'pass', detail: 'keeps Primer and consumer classes'}
    : {check: 'MERGE-CLASS', verdict: 'fail', detail: `class is \`${element.className}\``}
}

// `aria-describedby` takes an ID list, so Primer may add its own IDs to the consumer's.
function mergeStyleAttr(element: HTMLElement): HarnessResult[] {
  const ids = element.getAttribute('aria-describedby')?.split(/\s+/) ?? []
  return [
    element.style.outlineColor === 'rgb(255, 0, 0)'
      ? {check: 'MERGE-STYLE-ATTR', verdict: 'pass', detail: 'applies the consumer `style`'}
      : {check: 'MERGE-STYLE-ATTR', verdict: 'fail', detail: 'drops the consumer `style`'},
    ids.includes('consumer-hint')
      ? {check: 'MERGE-STYLE-ATTR', verdict: 'pass', detail: 'keeps the consumer ID in `aria-describedby`'}
      : {check: 'MERGE-STYLE-ATTR', verdict: 'fail', detail: 'drops the consumer ID from `aria-describedby`'},
  ]
}

function notRendered(checks: string[], detail: string): HarnessResult[] {
  return checks.map(check => ({check, verdict: 'not rendered', detail}))
}

const mergeChecks = [
  'SELECTOR-01',
  'MERGE-CLASS',
  'MERGE-STYLE-ATTR',
  'MERGE-REF',
  'MERGE-HANDLER',
  'MERGE-HANDLER-ORDER',
]

// Primer's handler on the same element shows the order when it calls preventDefault() or
// stopPropagation(): before the consumer's handler, or after it.
type Order = 'before' | 'after' | 'unknown'
function orderSpy() {
  const state: {order: Order} = {order: 'unknown'}
  const handler = vi.fn((event: React.SyntheticEvent) => {
    if (event.isDefaultPrevented() || event.isPropagationStopped()) {
      state.order = 'before'
      return
    }
    const own = event.currentTarget
    for (const method of ['preventDefault', 'stopPropagation'] as const) {
      const original = event[method].bind(event)
      event[method] = () => {
        if (event.currentTarget === own) state.order = 'after'
        original()
      }
    }
  })
  return {handler, state}
}

function handlerOrder(order: Order): HarnessResult {
  if (order === 'before') return {check: 'MERGE-HANDLER-ORDER', verdict: 'pass', detail: "runs Primer's handler first"}
  if (order === 'after')
    return {check: 'MERGE-HANDLER-ORDER', verdict: 'fail', detail: "runs the consumer handler before Primer's"}
  return {check: 'MERGE-HANDLER-ORDER', verdict: 'not observed', detail: 'does not show the handler order'}
}

async function probe(target: Target): Promise<HarnessResult[]> {
  const ref = createRef<HTMLElement>()
  const {handler: onClick, state: click} = orderSpy()
  const merged = await renderWith(target, {
    ref,
    className: 'consumer-class',
    style: {outlineColor: 'rgb(255, 0, 0)'},
    onClick,
    'aria-describedby': 'consumer-hint',
  })
  // The play function may have clicked the target already.
  onClick.mockClear()
  // Object.assign keeps TypeScript from narrowing the order to 'unknown' for the rest of the probe.
  Object.assign(click, {order: 'unknown'})
  const checks = [...mergeChecks, 'ACCESS-01', ...(target.documentsAs ? ['PART-AS'] : [])]
  const {element, opened} = merged
  if (!merged.rendered) return notRendered(checks, `the ${target.story.label} story does not render it`)
  const ownElement = 'renders no element of its own'
  const child = merged.baseElement.querySelector('[data-probe-child]')
  if (!element && child && rendersOwnElement(child, target.type) === false)
    return checks.map(check => ({check, verdict: 'n/a', detail: `${ownElement} and drops consumer props`}))
  if (!element && child)
    return checks.map(check => ({
      check,
      verdict: 'unresolved',
      detail: 'renders its children, but consumer props reach no element',
    }))
  if (!element) return notRendered(checks, `consumer props reach no element${opened}`)
  if (element.hasAttribute('data-probe-child'))
    return checks.map(check => ({check, verdict: 'n/a', detail: `${ownElement} and passes props to its child`}))

  const results: HarnessResult[] = [
    element.getAttribute('data-component') === target.name
      ? {check: 'SELECTOR-01', verdict: 'pass', detail: `renders \`data-component="${target.name}"\``}
      : {
          check: 'SELECTOR-01',
          verdict: 'fail',
          detail: `renders \`data-component="${element.getAttribute('data-component') ?? ''}"\``,
        },
    ...mergeStyleAttr(element),
    ref.current === element
      ? {check: 'MERGE-REF', verdict: 'pass', detail: 'forwards the consumer ref'}
      : {check: 'MERGE-REF', verdict: 'fail', detail: 'does not forward the consumer ref'},
  ]
  // Primer's handler shows when it wraps the consumer's, or when it affects the event.
  const attached = reactInternal<{onClick?: unknown}>(element, '__reactProps$')?.onClick
  await userEvent.click(element)
  const calls = onClick.mock.calls.length
  const primerRan = attached !== onClick || click.order !== 'unknown'
  results.push(
    calls !== 1
      ? {check: 'MERGE-HANDLER', verdict: 'fail', detail: `calls the consumer handler ${calls} times`}
      : primerRan
        ? {check: 'MERGE-HANDLER', verdict: 'pass', detail: "calls the consumer handler with Primer's"}
        : {
            check: 'MERGE-HANDLER',
            verdict: 'unresolved',
            detail: "attaches the consumer handler directly, so Primer's handler is not observed",
          },
    handlerOrder(click.order),
  )
  merged.unmount()

  const plain = await renderWith(target, {})
  results.push(
    mergeClass(element, plain.element ? Array.from(plain.element.classList) : null),
    plain.element ? accessibility(plain.element, plain.baseElement) : notRendered(['ACCESS-01'], 'not on screen')[0],
  )
  plain.unmount()

  if (target.documentsAs) {
    const swapRef = createRef<HTMLElement>()
    const swapClick = vi.fn()
    const swapped = await renderWith(target, {as: 'a', href: '#probe', ref: swapRef, onClick: swapClick})
    swapClick.mockClear()
    const swap = swapped.element
    if (!swap) results.push(...notRendered(['PART-AS'], 'not on screen with `as="a"`'))
    else {
      await userEvent.click(swap)
      const access = accessibility(swap, swapped.baseElement)
      const kept = swap.tagName === 'A' && swapRef.current === swap && swapClick.mock.calls.length === 1
      results.push(
        kept && access.verdict !== 'fail'
          ? {check: 'PART-AS', verdict: 'pass', detail: `\`as="a"\` keeps ref and handlers and ${access.detail}`}
          : {
              check: 'PART-AS',
              verdict: 'fail',
              detail: `\`as="a"\` renders \`${swap.tagName.toLowerCase()}\`, ref ${swapRef.current === swap ? 'kept' : 'lost'}, handler ${swapClick.mock.calls.length === 1 ? 'kept' : 'lost'}; ${access.detail}`,
            },
      )
    }
  }
  return results
}

const cases = await loadCases()

describe('harness', () => {
  it('finds CSF 4 stories and runs their play functions', async () => {
    expect(await findStory('../Button/', 'components-button--default')).not.toBeNull()
    const {docsEntry} = resolveComponent('ActionMenu')
    if (!docsEntry) {
      throw new Error('ActionMenu has no docs entry')
    }
    const found = await findStories(...docsEntry)
    if ('error' in found) {
      throw new Error(found.error)
    }

    const {baseElement, unmount} = await renderWith(
      {name: 'ActionMenu', type: main.ActionMenu, documentsAs: false, story: found.root},
      {},
    )
    await vi.waitFor(() => {
      expect(within(baseElement).getByRole('menu')).toBeVisible()
    })
    unmount()
  })

  it('resolves a component from its current docs file and import path', () => {
    const {docsEntry, value} = resolveComponent('Tooltip')
    expect(docsEntry?.[0]).toContain('/TooltipV2/')
    expect(value).toBe(next.Tooltip)
  })

  it('resolves a scorecard ID to the matching docs and entry point when two exports share a name', () => {
    const files = {
      '../Tooltip/Tooltip.docs.json': {name: 'Tooltip', importPath: '@primer/react/deprecated'},
      '../TooltipV2/Tooltip.docs.json': {id: 'tooltip_v2', name: 'Tooltip', importPath: '@primer/react/next'},
    }
    expect(resolveComponent('Tooltip', files).value).toBe(deprecated.Tooltip)
    const {docsEntry, value} = resolveComponent('tooltip_v2', files)
    expect(docsEntry?.[0]).toBe('../TooltipV2/Tooltip.docs.json')
    expect(value).toBe(next.Tooltip)
  })

  it('names the root of a case it cannot load by its docs name', async () => {
    const files = {'../Missing/Missing.docs.json': {id: 'missing_leaf', name: 'Missing'}}
    expect(await loadCases(['missing_leaf'], files)).toEqual([
      {component: 'missing_leaf', name: 'Missing', error: 'missing_leaf has no docs.json or export'},
    ])
  })

  it('keeps consumer props on the first instance when the story re-renders', async () => {
    const Item = (props: React.ComponentProps<'span'>) => <span {...props} />
    // Story hooks run inside the harness's Probe, so this state update re-renders Probe.
    function useStory() {
      const [ready, setReady] = React.useState(false)
      React.useEffect(() => {
        const timer = setTimeout(() => setReady(true))
        return () => clearTimeout(timer)
      }, [])
      return (
        <div data-ready={ready}>
          <Item>first</Item>
          <Item>second</Item>
        </div>
      )
    }
    const runner: Runner = {label: 'Default', useStory}
    const {baseElement, unmount} = await renderWith({name: 'Item', type: Item, documentsAs: false, story: runner}, {})
    await vi.waitFor(() => expect(baseElement.querySelector('[data-ready="true"]')).not.toBeNull())
    expect(baseElement.querySelectorAll('[data-probe="consumer"]')).toHaveLength(1)
    expect(baseElement.querySelector('[data-probe="consumer"]')?.textContent).toBe('first')
    unmount()
  })

  const probeElement = (type: unknown, node: ReactNode) =>
    probe({name: 'Probe', type, documentsAs: false, story: {label: 'Default', useStory: () => node}})
  const verdicts = (results: HarnessResult[], check: string) =>
    results.filter(result => result.check === check).map(({verdict, detail}) => ({verdict, detail}))

  it('only requires the consumer class on a part with no Primer class', async () => {
    const Trigger = React.forwardRef<HTMLButtonElement, React.ComponentProps<'button'>>((props, ref) => (
      <button ref={ref} type="button" {...props}>
        Open
      </button>
    ))
    expect(verdicts(await probeElement(Trigger, <Trigger />), 'MERGE-CLASS')).toEqual([
      {verdict: 'pass', detail: 'keeps the consumer class and has no Primer class'},
    ])
  })

  it('keeps the consumer ID in a merged `aria-describedby` and reports style and attributes separately', async () => {
    const Field = React.forwardRef<HTMLButtonElement, React.ComponentProps<'button'>>(
      ({className, style, 'aria-describedby': describedBy, ...props}, ref) => (
        <>
          <button
            ref={ref}
            type="button"
            className={['Primer', className].filter(Boolean).join(' ')}
            aria-describedby={['own-hint', describedBy].filter(Boolean).join(' ')}
            style={{...style, outlineColor: 'rgb(0, 0, 255)'}}
            {...props}
          >
            Save
          </button>
          <span id="own-hint">Hint</span>
        </>
      ),
    )
    const results = await probeElement(Field, <Field />)
    expect(verdicts(results, 'MERGE-CLASS')).toEqual([{verdict: 'pass', detail: 'keeps Primer and consumer classes'}])
    expect(verdicts(results, 'MERGE-STYLE-ATTR')).toEqual([
      {verdict: 'fail', detail: 'drops the consumer `style`'},
      {verdict: 'pass', detail: 'keeps the consumer ID in `aria-describedby`'},
    ])
  })

  it('reports ACCESS-01 as not observed when the target exposes no role', async () => {
    const Overlay = React.forwardRef<HTMLDivElement, React.ComponentProps<'div'>>((props, ref) => (
      <div ref={ref} {...props} />
    ))
    expect(verdicts(await probeElement(Overlay, <Overlay />), 'ACCESS-01')).toEqual([
      {verdict: 'not observed', detail: 'exposes no role the harness can see'},
    ])
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

for (const testCase of cases) {
  describe(testCase.component, () => {
    if ('error' in testCase) {
      it('has a Default story', ({task}) => {
        expect(testCase.error).toBeTypeOf('string')
        task.meta.componentApiHarness = {
          component: testCase.component,
          part: testCase.name,
          results: notRendered([...mergeChecks, 'ACCESS-01'], testCase.error),
        }
      })
      return
    }
    for (const target of testCase.targets) {
      it(target.name, async ({task}) => {
        // React warns when a ref reaches a component that cannot hold one. MERGE-REF records that result.
        vi.spyOn(console, 'error').mockImplementation(() => {})
        // A probe that throws still records every check, so the part is not silently dropped.
        let results: HarnessResult[]
        try {
          results = await probe(target)
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error)
          results = [...mergeChecks, 'ACCESS-01', ...(target.documentsAs ? ['PART-AS'] : [])].map(check => ({
            check,
            verdict: 'unresolved' as const,
            detail: `the probe threw: ${message.split('\n')[0]}`,
          }))
        }
        expect(results.length).toBeGreaterThan(0)
        task.meta.componentApiHarness = {component: testCase.component, part: target.name, results}
      })
    }
  })
}
