import React, {
  Children,
  createContext,
  isValidElement,
  cloneElement,
  useCallback,
  useContext,
  useState,
  useRef,
  type FC,
  type PropsWithChildren,
  useMemo,
} from 'react'
import type {IconProps} from '@primer/octicons-react'
import {UnderlineItemList, UnderlineWrapper, UnderlineItem} from '../../internal/components/UnderlineTabbedInterface'
import {useId} from '../../hooks'
import {invariant} from '../../utils/invariant'
import {warning} from '../../utils/warning'
import {useResizeObserver, type ResizeObserverEntry} from '../../hooks/useResizeObserver'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import classes from './UnderlinePanels.module.css'
import {clsx} from 'clsx'
import {isSlot} from '../../utils/is-slot'
import type {FCWithSlotMarker} from '../../utils/types'
import {Tabs, useTab, useTabList, useTabPanel} from '../Tabs'
import type {TabListHookProps} from '../Tabs/types'
import {resolveLabelledBy} from '../../internal/utils/idRefs'
import {useConsistentIdReferences} from '../../internal/hooks/useConsistentIdReferences'

export type UnderlinePanelsProps = {
  /**
   * Tabs (UnderlinePanels.Tab) and panels (UnderlinePanels.Panel) to render
   */
  children: React.ReactNode
  /**
   * Accessible name for the tab list
   */
  'aria-label'?: React.AriaAttributes['aria-label']
  /**
   * ID of the element containing the name for the tab list
   */
  'aria-labelledby'?: React.AriaAttributes['aria-labelledby']
  /**
   * The value of the selected tab, keyed to each `UnderlinePanels.Tab`/`UnderlinePanels.Panel`
   * `value`. Provide this (with `onChange`) for a controlled component where the selected tab is
   * the single source of truth.
   */
  value?: string
  /**
   * The value of the tab that should be selected by default, keyed to each tab's `value`. Use this
   * for an uncontrolled component. Cannot be combined with `value`.
   */
  defaultValue?: string
  /**
   * Called whenever the selected tab changes, for every selection method: pointer, Enter/Space, and Arrow/Home/End keys.
   * Unlike `UnderlinePanels.Tab`'s `onSelect`, which only fires on click and Enter/Space.
   */
  onChange?: ({value}: {value: string}) => void
  /**
   * Controls how tabs are activated with the keyboard. `'automatic'` selects on focus (Arrow/Home/End select immediately); `'manual'` moves focus only and commits selection on Enter, Space, or click.
   * Prefer `'manual'` when displaying a panel is not instant (e.g. it triggers a network request).
   *
   * @default 'automatic'
   */
  activationMode?: 'automatic' | 'manual'
  /**
   * Custom string to use when generating the IDs of tabs and `aria-labelledby` for the panels
   */
  id?: string
  /**
   * Loading state for all counters. It displays loading animation for individual counters until all are resolved. It is needed to prevent multiple layout shift.
   *
   * @default false
   */
  loadingCounters?: boolean
  /**
   * Class name for custom styling
   */
  className?: string
  /**
   * The HTML element or React component used to render the outermost element.
   *
   * @default 'div'
   */
  as?: React.ElementType
}

export type TabProps = PropsWithChildren<{
  /**
   * A value that uniquely identifies this tab, paired with the `UnderlinePanels.Panel` of the same
   * `value`. Provide this to use domain values (e.g. `'branch'`) with the container's controlled
   * `value`/`onChange` API. When omitted, tabs and panels are paired by their DOM order.
   */
  value?: string
  /**
   * Whether this is the selected tab. For more information about `aria-selected`, see [MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-selected).
   *
   * @default false
   */
  'aria-selected'?: boolean
  /**
   * Called when the tab is selected by click, Enter, or Space. It doesn't fire on arrow-key navigation; use the container's `onChange` for every selection method.
   */
  onSelect?: (event: React.KeyboardEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => void
  /**
   * Content of CounterLabel rendered after tab text label
   */
  counter?: number | string
  /**
   * Icon rendered before the tab text label
   */
  icon?: FC<IconProps>
}>

export type PanelProps = React.HTMLAttributes<HTMLDivElement> & {
  /**
   * A value that uniquely identifies this panel, paired with the `UnderlinePanels.Tab` of the same
   * `value`. When omitted, tabs and panels are paired by their DOM order.
   */
  value?: string
}

// Explicit consumer `value`, or a positional fallback pairing the Nth tab with the Nth panel.
type WithValue = {value?: string}

// Carries flags that affect every Tab's rendering but that don't belong on the
// consumer-facing Tab API. Passing them via context (instead of cloneElement)
// keeps each Tab element's props referentially stable across UnderlinePanels
// re-renders, so React.memo(Tab) can skip work when an unrelated piece of
// state changes.
type UnderlinePanelsContextValue = {
  iconsVisible: boolean
  loadingCounters: boolean | undefined
  /** Consumer-provided panel IDs by panel value, so each tab's `aria-controls` follows its panel */
  panelIds: PanelIds
  registerPanelId?: (value: string, id: string) => () => void
}
type PanelIds = ReadonlyMap<string, string>
// Shared when no panel sets an `id`, so a recomputed (but empty) map doesn't re-render memoized tabs
const NO_PANEL_IDS: PanelIds = new Map()
const UnderlinePanelsContext = createContext<UnderlinePanelsContextValue>({
  iconsVisible: true,
  loadingCounters: undefined,
  panelIds: NO_PANEL_IDS,
})

const UnderlinePanels: FCWithSlotMarker<UnderlinePanelsProps> = ({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  children,
  loadingCounters,
  className,
  value: controlledValue,
  defaultValue,
  onChange,
  activationMode = 'automatic',
  ...props
}) => {
  const [iconsVisible, setIconsVisible] = useState(true)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // We need to always call useId() because React Hooks must be
  // called in the exact same order in every component render
  const parentId = useId(props.id)

  const [tabs, tabPanels, tabsHaveIcons, selectedFromProps, tabValues, panelValues, childPanelIds] = useMemo(() => {
    // Derived in render (not an effect) to avoid an empty-tablist frame.
    const indices = {
      tab: 0,
      panel: 0,
    }

    const childrenWithProps = Children.map(children, child => {
      if (isValidElement<TabProps & WithValue>(child) && (child.type === Tab || isSlot(child, Tab))) {
        const value = child.props.value ?? `${indices.tab}`
        indices.tab++
        return cloneElement(child, {value})
      }

      if (isValidElement<PanelProps & WithValue>(child) && (child.type === Panel || isSlot(child, Panel))) {
        const value = child.props.value ?? `${indices.panel}`
        indices.panel++
        return cloneElement(child, {value})
      }
      return child
    })

    const tabs: React.ReactNode[] = []
    const tabPanels: React.ReactNode[] = []
    const tabValues: string[] = []
    const panelValues: string[] = []
    let panelIds: PanelIds = NO_PANEL_IDS
    let selectedFromProps: string | undefined
    for (const child of Children.toArray(childrenWithProps)) {
      if (!isValidElement(child)) continue
      if (child.type === Tab || isSlot(child, Tab)) {
        const value = (child.props as WithValue).value
        if (value !== undefined) tabValues.push(value)
        const ariaSelected = (child.props as {'aria-selected'?: boolean | string})['aria-selected']
        if (ariaSelected === true || ariaSelected === 'true') {
          selectedFromProps = value
        }
        tabs.push(child)
      } else if (child.type === Panel || isSlot(child, Panel)) {
        const {value, id} = child.props as PanelProps & WithValue
        if (value !== undefined) {
          panelValues.push(value)
          if (id) panelIds = new Map(panelIds).set(value, id)
        }
        tabPanels.push(child)
      }
    }

    const tabsHaveIcons = tabs.some(tab => React.isValidElement(tab) && tab.props.icon)

    return [tabs, tabPanels, tabsHaveIcons, selectedFromProps, tabValues, panelValues, panelIds] as const
  }, [children])

  // Hand-rolled rather than `useControllableState` because of the third, back-compat
  // `aria-selected` seed, which is re-synced during render.
  const isControlled = controlledValue !== undefined
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(() => defaultValue ?? selectedFromProps ?? '0')
  const [prevSelectedFromProps, setPrevSelectedFromProps] = useState(selectedFromProps)
  if (!isControlled && selectedFromProps !== prevSelectedFromProps) {
    setPrevSelectedFromProps(selectedFromProps)
    if (selectedFromProps !== undefined && selectedFromProps !== uncontrolledValue) {
      setUncontrolledValue(selectedFromProps)
    }
  }

  const selectedValue = isControlled ? controlledValue : uncontrolledValue

  // Fall back to the first tab when the value matches none, so the tablist keeps a tabbable
  // entry point. Does not fire `onChange`.
  const effectiveValue = tabValues.includes(selectedValue) ? selectedValue : (tabValues[0] ?? selectedValue)

  const handleValueChange = (value: string) => {
    if (!isControlled) {
      setUncontrolledValue(value)
    }
    onChange?.({value})
  }

  const {tabListProps} = useTabList<HTMLUListElement>({
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ref: listRef,
  } as TabListHookProps<HTMLUListElement>)

  // Panels wrapped in other components can set an id the root can't read during render, so they also register it.
  const [registeredPanelIds, setRegisteredPanelIds] = useState<PanelIds>(NO_PANEL_IDS)
  const registerPanelId = useCallback((value: string, id: string) => {
    setRegisteredPanelIds(ids => (ids.get(value) === id ? ids : new Map(ids).set(value, id)))
    return () =>
      setRegisteredPanelIds(ids => {
        if (ids.get(value) !== id) return ids
        const next = new Map(ids)
        next.delete(value)
        return next
      })
  }, [])
  const panelIds = useMemo(
    () => (registeredPanelIds.size ? new Map([...childPanelIds, ...registeredPanelIds]) : childPanelIds),
    [childPanelIds, registeredPanelIds],
  )

  const contextValue = useMemo<UnderlinePanelsContextValue>(
    () => ({iconsVisible, loadingCounters, panelIds, registerPanelId}),
    [iconsVisible, loadingCounters, panelIds, registerPanelId],
  )

  // Mirror iconsVisible into a ref so the list observer below can read it
  // without being re-created on every toggle (re-creating the observer
  // would re-trigger its initial callback and churn extra work).
  const iconsVisibleRef = useRef(iconsVisible)
  useIsomorphicLayoutEffect(() => {
    iconsVisibleRef.current = iconsVisible
  }, [iconsVisible])

  // The list's natural width (icons + labels), kept in sync via a
  // ResizeObserver on the list — never read in render, so updates don't
  // cause commits. Only refreshed while icons are visible: when icons are
  // hidden the list is at its compressed width, which is not the value we
  // want to compare against. The ResizeObserver fires synchronously on
  // observe, which seeds the ref on mount for free.
  const listWidthRef = useRef(0)
  useResizeObserver(
    (entries: ResizeObserverEntry[]) => {
      if (!tabsHaveIcons) return
      if (!iconsVisibleRef.current) return
      listWidthRef.current = entries[0].contentRect.width
    },
    listRef,
    [],
  )

  // when the wrapper resizes, check if the icons should be visible
  // by comparing the wrapper width to the list width
  useResizeObserver(
    (resizeObserverEntries: ResizeObserverEntry[]) => {
      if (!tabsHaveIcons) {
        return
      }

      const wrapperWidth = resizeObserverEntries[0].contentRect.width

      setIconsVisible(wrapperWidth > listWidthRef.current)
    },
    wrapperRef,
    [],
  )

  if (__DEV__) {
    const selectedTabs = tabs.filter(tab => {
      const ariaSelected = React.isValidElement(tab) && tab.props['aria-selected']

      return ariaSelected === true || ariaSelected === 'true'
    })

    // Structural problems throw; recoverable misconfiguration warns.
    invariant(selectedTabs.length <= 1, 'Only one tab can be selected at a time.')

    invariant(
      tabs.length === tabPanels.length,
      `The number of tabs and panels must be equal. Counted ${tabs.length} tabs and ${tabPanels.length} panels.`,
    )

    // Tab and panel ids are derived from `value`, so duplicates would collide.
    const duplicateTabValue = tabValues.find((value, index) => tabValues.indexOf(value) !== index)
    invariant(
      duplicateTabValue === undefined,
      `Every tab must have a unique \`value\`. Found duplicate "${duplicateTabValue}".`,
    )
    const duplicatePanelValue = panelValues.find((value, index) => panelValues.indexOf(value) !== index)
    invariant(
      duplicatePanelValue === undefined,
      `Every panel must have a unique \`value\`. Found duplicate "${duplicatePanelValue}".`,
    )

    const unmatchedTabValue = tabValues.find(value => !panelValues.includes(value))
    invariant(
      unmatchedTabValue === undefined,
      `Tab with \`value\` "${unmatchedTabValue}" has no matching panel. Give a \`UnderlinePanels.Panel\` the same \`value\`.`,
    )

    warning(
      isControlled && selectedTabs.length > 0,
      'UnderlinePanels: do not combine the controlled `value` prop with `aria-selected` on a tab. `value` takes precedence; use `value`/`onChange` (or `defaultValue`) to drive selection.',
    )

    warning(
      controlledValue !== undefined && defaultValue !== undefined,
      'UnderlinePanels: do not combine the controlled `value` prop with `defaultValue`. `value` takes precedence; use one or the other.',
    )

    // Already clamped to the first tab above; warn since it's rarely intended.
    const providedValue = controlledValue ?? defaultValue
    warning(
      providedValue !== undefined && tabValues.length > 0 && !tabValues.includes(providedValue),
      `UnderlinePanels: the selected value "${providedValue}" does not match any tab, so the first tab is selected instead. Provide a \`value\`/\`defaultValue\` that matches a \`UnderlinePanels.Tab\` \`value\`.`,
    )
  }

  return (
    <UnderlinePanelsContext.Provider value={contextValue}>
      <Tabs
        id={parentId}
        value={effectiveValue}
        activationMode={activationMode}
        onValueChange={({value}) => handleValueChange(value)}
      >
        <UnderlineWrapper
          ref={wrapperRef}
          data-icons-visible={iconsVisible}
          className={clsx(className, classes.StyledUnderlineWrapper)}
          {...props}
        >
          {/* @ts-expect-error ref needs a non nullable ref */}
          <UnderlineItemList {...tabListProps}>{tabs}</UnderlineItemList>
        </UnderlineWrapper>
        {tabPanels}
      </Tabs>
    </UnderlinePanelsContext.Provider>
  )
}

const TabImpl: FC<TabProps & WithValue> = ({onSelect, value, ...itemProps}) => {
  const {loadingCounters, panelIds} = useContext(UnderlinePanelsContext)
  const {tabProps} = useTab<HTMLButtonElement>({value: value ?? ''})
  const consistentIdReferences = useConsistentIdReferences()
  const panelId = consistentIdReferences
    ? (panelIds.get(value ?? '') ?? tabProps['aria-controls'])
    : // primer_react_consistent_id_references off: aria-controls doesn't follow a consumer id on the panel
      tabProps['aria-controls']
  const {onKeyDown: tabOnKeyDown, onMouseDown: tabOnMouseDown, onFocus: tabOnFocus, ...restTabProps} = tabProps

  return (
    <UnderlineItem
      as="button"
      {...itemProps}
      {...restTabProps}
      aria-controls={panelId}
      type="button"
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        if (!event.defaultPrevented && typeof onSelect === 'function') {
          onSelect(event)
        }
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
        tabOnKeyDown?.(event)
        if ((event.key === ' ' || event.key === 'Enter') && !event.defaultPrevented && typeof onSelect === 'function') {
          onSelect(event)
        }
      }}
      onMouseDown={tabOnMouseDown}
      onFocus={tabOnFocus}
      loadingCounters={loadingCounters}
    />
  )
}

// Memoized so an UnderlinePanels re-render (e.g. iconsVisible flipping) only
// re-renders Tabs whose own props changed; iconsVisible/loadingCounters reach
// Tab via context.
TabImpl.displayName = 'UnderlinePanels.Tab'
const Tab = React.memo(TabImpl) as unknown as FCWithSlotMarker<TabProps>

Tab.displayName = 'UnderlinePanels.Tab'

const PanelImpl: FC<PanelProps & WithValue> = ({children, value, ...panelRest}) => {
  const {tabPanelProps} = useTabPanel<HTMLDivElement>({value: value ?? ''})
  const {registerPanelId} = useContext(UnderlinePanelsContext)
  const customId = panelRest.id
  const consistentIdReferences = useConsistentIdReferences()
  const idRefProps = consistentIdReferences
    ? {
        id: customId ?? tabPanelProps.id,
        'aria-labelledby': resolveLabelledBy(panelRest, tabPanelProps['aria-labelledby']),
      }
    : // primer_react_consistent_id_references off: the panel's own id and label replace the consumer's
      {}
  useIsomorphicLayoutEffect(() => {
    if (!registerPanelId || !customId || value === undefined) return
    return registerPanelId(value, customId)
  }, [registerPanelId, customId, value])

  return (
    <div {...panelRest} {...tabPanelProps} {...idRefProps}>
      {children}
    </div>
  )
}

PanelImpl.displayName = 'UnderlinePanels.Panel'
const Panel = PanelImpl as unknown as FCWithSlotMarker<PanelProps>

Panel.displayName = 'UnderlinePanels.Panel'

export default Object.assign(UnderlinePanels, {Panel, Tab})

Tab.__SLOT__ = Symbol('UnderlinePanels.Tab')
Panel.__SLOT__ = Symbol('UnderlinePanels.Panel')
