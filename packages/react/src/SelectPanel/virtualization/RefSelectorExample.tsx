import type React from 'react'
import {useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react'
import {defaultRangeExtractor, useVirtualizer, type Virtualizer} from '@tanstack/react-virtual'
import {
  ActionList,
  Label,
  SelectPanel,
  type SelectPanelRootProps,
  type SelectPanelValue,
  type SelectPanelVirtualState,
} from '../..'
import {Tabs, useTab, useTabList, useTabPanel} from '../../experimental'
import classes from './RefSelectorExample.module.css'

const refs = Array.from({length: 1_000}, (_, index) => ({
  value: index,
  label:
    index === 0
      ? 'main'
      : index % 3 === 0
        ? `feature/${index}/improve-keyboard-navigation-and-accessibility-for-the-repository-reference-selector`
        : `release-${index}`,
  disabled: index === 999,
}))

type RefItem = (typeof refs)[number] & {defaultBranch?: boolean}
type RefVirtualizer = Virtualizer<HTMLDivElement, HTMLLIElement>

export function MeasuredRefList({items, label = 'Refs'}: {items: readonly RefItem[]; label?: string}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const virtualizerRef = useRef<RefVirtualizer | null>(null)
  const requestedValue = useRef<SelectPanelValue>()
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keyboard-scrollable viewport; ScrollableRegion does not forward the ref needed for measurement.
    <div className={classes.Viewport} ref={viewportRef} role="region" aria-label={`${label} options`} tabIndex={0}>
      <SelectPanel.List
        aria-label={label}
        className={classes.List}
        virtualization={{
          items,
          onRequestVisible: ({value}) => {
            requestedValue.current = value
            const virtualizer = virtualizerRef.current
            const offset = virtualizer?.getOffsetForIndex(
              items.findIndex(item => Object.is(item.value, value)),
              'auto',
            )
            if (virtualizer && offset) virtualizer.scrollToOffset(offset[0])
          },
          getPageValue: ({value, direction}) => {
            const virtualizer = virtualizerRef.current
            const index = items.findIndex(item => Object.is(item.value, value))
            const start = virtualizer?.getOffsetForIndex(index, 'start')?.[0] ?? 0
            const offset = Math.max(
              0,
              start + (direction === 'next' ? 1 : -1) * (viewportRef.current?.clientHeight ?? 0),
            )
            const destination = virtualizer?.getVirtualItemForOffset(offset)?.index ?? index
            return items[destination].value
          },
        }}
      >
        {state => (
          <MeasuredRows
            items={items}
            state={state}
            viewportRef={viewportRef}
            virtualizerRef={virtualizerRef}
            requestedValue={requestedValue}
          />
        )}
      </SelectPanel.List>
    </div>
  )
}

function MeasuredRows({
  items,
  state,
  viewportRef,
  virtualizerRef,
  requestedValue,
}: {
  items: readonly RefItem[]
  state: SelectPanelVirtualState
  viewportRef: React.RefObject<HTMLDivElement>
  virtualizerRef: React.MutableRefObject<RefVirtualizer | null>
  requestedValue: React.MutableRefObject<SelectPanelValue | undefined>
}) {
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLLIElement>({
    count: items.length,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => 48,
    getItemKey: index => items[index].value,
    overscan: 3,
    rangeExtractor: range => {
      const pinned = [state.activeValue, state.pendingValue]
        .map(value => items.findIndex(item => Object.is(item.value, value)))
        .filter(index => index >= 0)
      return [...new Set([...defaultRangeExtractor(range), ...pinned])].sort((a, b) => a - b)
    },
  })
  useImperativeHandle(virtualizerRef, () => virtualizer, [virtualizer])
  // Refine after measurement without scrollToIndex's asynchronous retries outliving a tab.
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-pass-data-to-parent -- Shared imperative scroll request, not parent React state.
    const index = items.findIndex(item => Object.is(item.value, requestedValue.current))
    const viewport = viewportRef.current
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- A filter can invalidate the pending measurement.
    if (index < 0 || !viewport) {
      requestedValue.current = undefined
      return
    }
    const row = viewport.querySelector<HTMLElement>(`[data-index="${index}"]`)
    const bounds = row?.getBoundingClientRect()
    const viewportBounds = viewport.getBoundingClientRect()
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Row geometry is only available after rendering and measuring.
    if (bounds && bounds.top >= viewportBounds.top && bounds.bottom <= viewportBounds.bottom + 1) {
      requestedValue.current = undefined
      return
    }
    const offset = virtualizer.getOffsetForIndex(index, 'auto')
    if (offset) virtualizer.scrollToOffset(offset[0])
  })
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    let width = viewport.clientWidth
    const observer = new ResizeObserver(() => {
      if (viewport.clientWidth === width) return
      width = viewport.clientWidth
      virtualizer.measure()
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [viewportRef, virtualizer])

  return (
    <>
      <li role="presentation" aria-hidden="true" style={{height: virtualizer.getTotalSize()}} />
      {virtualizer.getVirtualItems().map(row => {
        const item = items[row.index]
        return (
          <SelectPanel.Item
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            data-index={row.index}
            ref={virtualizer.measureElement}
            className={classes.Row}
            style={{transform: `translateY(${row.start}px)`}}
          >
            <span className={classes.Name}>{item.label}</span>
            {item.defaultBranch && (
              // eslint-disable-next-line primer-react/direct-slot-children -- SelectPanel.Item forwards these ActionList slots.
              <ActionList.TrailingVisual>
                <Label>default</Label>
              </ActionList.TrailingVisual>
            )}
          </SelectPanel.Item>
        )
      })}
    </>
  )
}

function RefTab({value, children}: React.PropsWithChildren<{value: string}>) {
  const {tabProps} = useTab<HTMLButtonElement>({value})
  return (
    <button type="button" className={classes.Tab} {...tabProps}>
      {children}
    </button>
  )
}

function RefTabs() {
  const {tabListProps} = useTabList<HTMLDivElement>({'aria-label': 'Reference type'})
  return (
    <div className={classes.Tabs} {...(tabListProps as React.ComponentPropsWithRef<'div'>)}>
      <RefTab value="branches">Branches</RefTab>
      <RefTab value="tags">Tags</RefTab>
    </div>
  )
}

function RefPanel({value, children}: React.PropsWithChildren<{value: string}>) {
  const {tabPanelProps} = useTabPanel<HTMLDivElement>({value})
  return <div {...tabPanelProps}>{children}</div>
}

export function RefSelectorExample({onSelectedChange, ...props}: SelectPanelRootProps) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('branches')
  const [selected, setSelected] = useState<SelectPanelValue[]>([])
  const items = useMemo(
    () =>
      refs
        .map(item => ({
          ...item,
          label: tab === 'tags' ? `v1.0-${item.label}` : item.label,
          defaultBranch: tab === 'branches' && item.value === 0,
        }))
        .filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
    [query, tab],
  )
  return (
    <SelectPanel.Root
      selected={selected}
      onSelectedChange={values => {
        setSelected(values)
        onSelectedChange?.(values)
      }}
      filterValue={query}
      onFilterChange={setQuery}
      {...props}
    >
      <SelectPanel.Trigger>Choose a ref ({selected.length})</SelectPanel.Trigger>
      <SelectPanel.Overlay width="large">
        <SelectPanel.Content>
          <SelectPanel.Header>
            <SelectPanel.Title>Switch branches or tags</SelectPanel.Title>
            <SelectPanel.CloseButton />
          </SelectPanel.Header>
          <SelectPanel.SearchInput aria-label="Find a ref" />
          <Tabs value={tab} onValueChange={({value}) => setTab(value)}>
            <RefTabs />
            {['branches', 'tags'].map(value => (
              <RefPanel key={value} value={value}>
                {tab === value && <MeasuredRefList key={value} items={items} label={value} />}
              </RefPanel>
            ))}
          </Tabs>
          {items.length === 0 && (
            <SelectPanel.Message variant="empty" size="inline" title="No matching refs">
              Try a different name.
            </SelectPanel.Message>
          )}
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  )
}
