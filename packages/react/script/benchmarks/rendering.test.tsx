import {GearIcon} from '@primer/octicons-react'
import {act, cleanup, render} from '@testing-library/react'
import React, {Profiler, useState} from 'react'
import {afterEach, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {ActionList} from '../../src/ActionList'
import {IconButton} from '../../src/Button'
import {DataTable} from '../../src/DataTable'
import {SelectPanel, type ItemInput} from '../../src/SelectPanel'
import {TreeView} from '../../src/TreeView'

afterEach(() => {
  vi.restoreAllMocks()
})

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

function summary(values: number[]) {
  const samples = values.map(value => Number(value.toFixed(2)))
  const sorted = [...samples].sort((a, b) => a - b)
  return {median: sorted[Math.floor(sorted.length / 2)], min: sorted[0], max: sorted[sorted.length - 1], samples}
}

// Count forwardRef calls directly. A cached leading visual can stay unchanged even
// when its containing item renders. Keep these spies out of the timed pass.
function spyOnRender(component: object) {
  return vi.spyOn(component as {render: (props: {id?: string}) => React.ReactNode}, 'render')
}

interface Interaction {
  view: React.ReactElement
  prepare: () => Promise<void>
  interact: () => Promise<void>
  reset: () => Promise<void>
  count: () => number
}

async function measure(name: string, setup: (instrument: boolean) => Interaction) {
  const durations: number[] = []
  const commits: number[] = []
  const renders: number[] = []

  for (const instrument of [false, true]) {
    const scenario = setup(instrument)
    const times: number[] = []
    render(
      <Profiler id={name} onRender={(_id, _phase, ms) => times.push(ms)}>
        {scenario.view}
      </Profiler>,
    )
    await scenario.prepare()
    if (instrument) expect(scenario.count()).toBeGreaterThan(0)

    // Discard one warmup per pass. Let focus and reset work settle outside the sample.
    for (let run = 0; run <= (instrument ? 3 : 7); run++) {
      await nextFrame()
      await nextFrame()
      times.length = 0
      const before = scenario.count()
      await scenario.interact()
      await nextFrame()
      await nextFrame()
      expect(times.length).toBeGreaterThan(0)
      if (run > 0) {
        if (instrument) {
          renders.push(scenario.count() - before)
        } else {
          durations.push(times.reduce((sum, ms) => sum + ms, 0))
          commits.push(times.length)
        }
      }
      await scenario.reset()
    }
    cleanup()
  }
  return JSON.stringify({react: React.version, name, renders, commits, renderMs: summary(durations)})
}

const noop = () => {}
for (const identity of ['stable', 'inline']) {
  it(`SelectPanel: filter 1000 ${identity} items`, async ({task, annotate}) => {
    const report = await measure(task.name, instrument => {
      const spy = instrument ? spyOnRender(ActionList.Item) : undefined
      const createItems = () =>
        Array.from({length: 1000}, (_, id) => ({id, text: `Item ${id}`, leadingVisual: GearIcon}))
      const stableItems = createItems()
      const selected: ItemInput[] = []
      function Panel() {
        const [filterValue, onFilterChange] = useState('')
        return (
          <SelectPanel
            title="Items"
            open
            onOpenChange={noop}
            onSelectedChange={noop}
            selected={selected}
            filterValue={filterValue}
            onFilterChange={onFilterChange}
            items={identity === 'stable' ? stableItems : createItems()}
          />
        )
      }
      const input = page.getByRole('combobox')
      return {
        view: <Panel />,
        prepare: () => userEvent.click(input),
        async interact() {
          await userEvent.keyboard('i')
          await expect.element(input).toHaveValue('i')
          expect(document.querySelectorAll('[role="option"]')).toHaveLength(1000)
        },
        async reset() {
          await userEvent.keyboard('{Backspace}')
          await expect.element(input).toHaveValue('')
        },
        count: () => spy?.mock.calls.length ?? 0,
      }
    })
    await annotate(report)
  })
}

it('DataTable: select one of 1000 rows', async ({task, annotate}) => {
  const report = await measure(task.name, instrument => {
    let cells = 0
    const data = Array.from({length: 1000}, (_, id) => ({id, name: `Item ${id}`, status: 'Open'}))
    const columns = (['id', 'name', 'status'] as const).map(field => ({
      field,
      header: field,
      renderCell(row: (typeof data)[number]) {
        if (instrument) cells++
        return row[field]
      },
    }))
    const checkbox = page.getByRole('checkbox', {name: 'Select row 1', exact: true})
    return {
      view: <DataTable data={data} columns={columns} rowSelection />,
      prepare: async () => {
        expect(document.querySelectorAll('tbody tr')).toHaveLength(data.length)
        await expect.element(checkbox).not.toBeChecked()
      },
      async interact() {
        await userEvent.click(checkbox)
        await expect.element(checkbox).toBeChecked()
      },
      async reset() {
        await userEvent.click(checkbox)
        await expect.element(checkbox).not.toBeChecked()
      },
      count: () => cells,
    }
  })
  await annotate(report)
})

for (const size of [10, 100, 400]) {
  it(`TreeView: focus parent of ${size} children`, async ({task, annotate}) => {
    const report = await measure(task.name, instrument => {
      const spy = instrument ? spyOnRender(TreeView.Item) : undefined
      const parent = page.getByRole('treeitem', {name: 'Folder', exact: true})
      const focusBefore = async () => {
        const button = page.getByRole('button', {name: 'Before'})
        act(() => button.element().focus())
        await expect.element(button).toHaveFocus()
      }
      return {
        view: (
          <>
            <button type="button">Before</button>
            <TreeView aria-label="Files">
              <TreeView.Item id="parent" defaultExpanded>
                Folder
                <TreeView.SubTree>
                  {Array.from({length: size}, (_, i) => (
                    <TreeView.Item key={i} id={`file-${i}`}>
                      File {i}
                    </TreeView.Item>
                  ))}
                </TreeView.SubTree>
              </TreeView.Item>
            </TreeView>
          </>
        ),
        async prepare() {
          expect(page.getByRole('treeitem').elements()).toHaveLength(size + 1)
          await focusBefore()
        },
        async interact() {
          await userEvent.keyboard('{Tab}')
          await expect.element(parent).toHaveFocus()
          await expect.element(parent).toHaveAttribute('aria-expanded', 'true')
        },
        reset: focusBefore,
        count: () => spy?.mock.calls.filter(([props]) => props.id !== 'parent').length ?? 0,
      }
    })
    await annotate(report)
  })
}

for (const size of [300, 1000, 3000]) {
  for (const tooltip of [true, false]) {
    const name = `IconButton: ${size} buttons ${tooltip ? 'with' : 'without'} tooltips`
    it(name, async ({annotate}) => {
      const buttons = Array.from({length: size}, (_, i) => (
        // eslint-disable-next-line primer-react/a11y-remove-disable-tooltip -- control for the built-in tooltip cost
        <IconButton key={i} icon={GearIcon} aria-label={`Settings ${i}`} unsafeDisableTooltip={!tooltip} />
      ))
      const mount: number[] = []
      const durations: number[] = []
      const commits: number[] = []
      const unmount: number[] = []
      const renders: number[] = []
      // Profiler does not fire for unmount. Time both synchronous RTL operations.
      for (const instrument of [false, true]) {
        const spy = instrument ? spyOnRender(IconButton) : undefined
        for (let run = 0; run <= (instrument ? 3 : 5); run++) {
          await nextFrame()
          spy?.mockClear()
          const times: number[] = []
          const start = performance.now()
          const result = render(
            <Profiler id={name} onRender={(_id, _phase, ms) => times.push(ms)}>
              {buttons}
            </Profiler>,
          )
          const mountMs = performance.now() - start
          expect(times.length).toBeGreaterThan(0)
          expect(result.container.querySelectorAll('button')).toHaveLength(size)
          expect(result.container.querySelectorAll('button[aria-labelledby]')).toHaveLength(tooltip ? size : 0)
          const end = performance.now()
          result.unmount()
          const unmountMs = performance.now() - end
          expect(result.container).toBeEmptyDOMElement()
          cleanup()
          if (run === 0) continue
          if (spy) {
            expect(spy.mock.calls.length).toBeGreaterThanOrEqual(size)
            renders.push(spy.mock.calls.length)
          } else {
            commits.push(times.length)
            durations.push(times.reduce((sum, ms) => sum + ms, 0))
            mount.push(mountMs)
            unmount.push(unmountMs)
          }
        }
      }
      await annotate(
        JSON.stringify({
          react: React.version,
          name,
          renders,
          commits,
          renderMs: summary(durations),
          mountMs: summary(mount),
          unmountMs: summary(unmount),
        }),
      )
    })
  }
}
