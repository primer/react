import {
  memo,
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import type {Column} from './column'
import {useTable, type Cell} from './useTable'
import type {SortDirection} from './sorting'
import type {DataTableData, DataTableRowGroup, DataTableRowId, UniqueRow} from './row'
import type {IsAny, ObjectPaths} from './utils'
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableSortHeader,
  TableSelectionHeader,
  TableCell,
  TableRowSelection,
} from './Table'
import {TableGroup} from './TableGroup'
import {TableBulkActions, type TableBulkActionsProps} from './TableBulkActions'
import {TableSelectionAnnouncementContext} from './TableSelectionAnnouncementContext'
import classes from './TableBulkActions.module.css'
import VisuallyHidden from '../_VisuallyHidden'
import {useAnnounce} from '../internal/hooks/useAnnounce'

export interface DataTableBulkActionsContext {
  selectedRows: ReadonlySet<DataTableRowId>
  selectedCount: number
  clearSelection: () => void
}

export interface DataTableSelectionAnnouncementContext {
  selectedCount: number
  /**
   * Whether the active bulk-action toolbar contains rendered content.
   */
  bulkActionsAvailable: boolean
}

function defaultSelectionAnnouncement({selectedCount, bulkActionsAvailable}: DataTableSelectionAnnouncementContext) {
  const message =
    selectedCount === 0 ? 'Selection cleared' : `${selectedCount} ${selectedCount === 1 ? 'row' : 'rows'} selected`

  if (bulkActionsAvailable && selectedCount > 0) {
    return `${message}, additional bulk actions available`
  }

  return message
}

// ----------------------------------------------------------------------------
// DataTable
// ----------------------------------------------------------------------------

type DataTableBaseProps<Data extends UniqueRow> = {
  /**
   * Provide an id to an element which uniquely describes this table
   */
  'aria-describedby'?: string

  /**
   * Provide an id to an element which uniquely labels this table
   */
  'aria-labelledby'?: string

  /**
   * Specify the amount of space that should be available around the contents of
   * a cell
   *
   * @default 'normal'
   */
  cellPadding?: 'condensed' | 'normal' | 'spacious'

  /**
   * Provide the columns for the table and the fields in `data` to which they
   * correspond. Keep the same array between renders, for example with
   * `useMemo`, so that only the rows that change render again. Create a new
   * array when a value that `renderCell` reads from outside the row changes
   */
  columns: Array<Column<Data>>

  /**
   * Provide the id or field of the column by which the table is sorted. The
   * rows are sorted by this column on the first render, so the input data
   * does not need to be sorted beforehand. With `externalSorting`, the table
   * does not sort the rows, and the input data must arrive in the desired order
   */
  initialSortColumn?: ObjectPaths<Data> | string | number

  /**
   * Provide the sort direction that the table should be sorted by on the
   * currently sorted column
   */
  initialSortDirection?: Exclude<SortDirection, 'NONE'>

  /**
   * When true, disables client-side sorting for all sortable columns in the
   * table. Use this when sorting is handled server-side. The `onToggleSort`
   * callback will still be fired when a sortable column header is clicked.
   *
   * @default false
   */
  externalSorting?: boolean

  /**
   * Provide a function to determine the unique identifier for each row.
   * This function allows you to customize the key used for the row.
   * By default, the table uses the `id` field from the data.
   * @param rowData The row data object for which the ID is being retrieved.
   * @returns The unique identifier for the row, which can be a string or number.
   */
  getRowId?: (rowData: Data) => DataTableRowId

  /**
   * Fires every time the user clicks a sortable column header. It reports
   * the column id that is now sorted and the direction after the toggle
   * (never `"NONE"`).
   */
  onToggleSort?: (columnId: ObjectPaths<Data> | string | number, direction: Exclude<SortDirection, 'NONE'>) => void

  /**
   * Render row checkboxes and a select-all checkbox for the current page.
   * Collapsible groups also get a checkbox for their selectable members.
   *
   * @default false
   */
  rowSelection?: boolean

  /**
   * Control selection using stable IDs from `getRowId`. Missing or
   * non-selectable IDs stay stored but do not count as selected.
   */
  selectedRows?: ReadonlySet<DataTableRowId>

  /**
   * Set the initial selection for an uncontrolled table. Uncontrolled
   * selection is intended for static, single-page data.
   */
  defaultSelectedRows?: ReadonlySet<DataTableRowId>

  /**
   * Receive a new selection set when a checkbox is toggled. Data changes alone
   * do not trigger this callback.
   */
  onSelectionChange?: ({selectedRows}: {selectedRows: Set<DataTableRowId>}) => void

  /**
   * Determine which rows can be selected and counted by select-all.
   */
  isRowSelectable?: (row: Data) => boolean

  /**
   * Localize the live announcement after the selected row count changes. Receives selectedCount and whether the active bulk-action toolbar contains rendered content.
   */
  getSelectionAnnouncement?: (context: DataTableSelectionAnnouncementContext) => string

  /**
   * Enable group disclosures. Collapsing only hides members; selection and
   * select-all still include them.
   *
   * @default false
   */
  collapsibleGroups?: boolean

  /**
   * Localize the description shared by each group checkbox and disclosure. The
   * count includes all members, including non-selectable rows, and defaults to
   * "1 row" or "N rows".
   */
  getGroupRowCountLabel?: (rowCount: number) => string

  /**
   * Control expanded groups by stable `groupId`. String and numeric IDs remain
   * distinct.
   */
  expandedGroups?: ReadonlySet<DataTableRowId>

  /**
   * Initially expanded group IDs. Defaults to all groups in the initial data;
   * groups introduced later start collapsed.
   */
  defaultExpandedGroups?: ReadonlySet<DataTableRowId>

  /**
   * Receive a new expansion set on a disclosure request. Sorting and data
   * replacement do not emit this callback or clear stored IDs.
   */
  onExpandedGroupsChange?: ({expandedGroups}: {expandedGroups: Set<DataTableRowId>}) => void

  /**
   * Render actions in place of the visible column labels when `rowSelection`
   * is enabled and selectable rows are selected. The context excludes missing
   * and non-selectable rows.
   */
  renderBulkActions?: (context: DataTableBulkActionsContext) => ReactNode

  /**
   * Localize the bulk-action group name and visible selected count.
   */
  bulkActionsProps?: Pick<TableBulkActionsProps, 'aria-label' | 'getSelectedCountLabel'>

  /**
   * Override where focus returns when a focused bulk action disappears.
   * Defaults to the select-all checkbox, or the table when no selectable rows
   * remain. Focus the consumer already moved is left alone.
   */
  bulkActionsReturnFocusRef?: RefObject<HTMLElement | null>
}

export type DataTableProps<Data extends UniqueRow> = DataTableBaseProps<Data> & {
  /**
   * Provide rows, row groups, or a mixture of both to render in the table, in
   * display order. Keep the same array and row objects between renders, and
   * replace a row object instead of mutating it when its data changes.
   */
  data: DataTableData<Data>
}

function defaultGetRowId<D extends UniqueRow>(row: D) {
  return row.id
}

type DataFromItem<Item> = Item extends DataTableRowGroup<infer Data> ? Data : Item extends UniqueRow ? Item : never

type DataFromInput<Input extends DataTableData<UniqueRow>> =
  IsAny<Input> extends true ? UniqueRow : DataFromItem<Input[number]>

type InferredDataTableProps<Input extends DataTableData<UniqueRow>> = DataTableBaseProps<DataFromInput<Input>> & {
  /**
   * Provide rows, row groups, or a mixture of both to render in the table, in
   * display order. Keep the same array and row objects between renders, and
   * replace a row object instead of mutating it when its data changes.
   */
  data: Input & DataTableData<DataFromInput<Input>>
}

interface DataTableComponent {
  <Data extends UniqueRow>(props: DataTableProps<Data>): ReactElement
  <Input extends DataTableData<UniqueRow>>(props: InferredDataTableProps<Input>): ReactElement
}

function DataTableImplementation<Data extends UniqueRow>({
  'aria-labelledby': labelledby,
  'aria-describedby': describedby,
  cellPadding,
  columns,
  data,
  initialSortColumn,
  initialSortDirection,
  externalSorting,
  getRowId = defaultGetRowId,
  onToggleSort,
  rowSelection = false,
  selectedRows,
  defaultSelectedRows,
  onSelectionChange,
  isRowSelectable,
  getSelectionAnnouncement = defaultSelectionAnnouncement,
  collapsibleGroups = false,
  getGroupRowCountLabel,
  expandedGroups,
  defaultExpandedGroups,
  onExpandedGroupsChange,
  renderBulkActions,
  bulkActionsProps,
  bulkActionsReturnFocusRef,
}: DataTableProps<Data>) {
  const selectionCheckboxRef = useRef<HTMLInputElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const bulkActionsRef = useRef<HTMLDivElement>(null)
  const bulkActionsId = useId()
  const table = useTable({
    data,
    columns,
    initialSortColumn,
    initialSortDirection,
    getRowId,
    externalSorting,
    rowSelection,
    selectedRows,
    defaultSelectedRows,
    onSelectionChange,
    isRowSelectable,
    collapsibleGroups,
    expandedGroups,
    defaultExpandedGroups,
    onExpandedGroupsChange,
  })
  const {headers, bodies, actions, selection, gridTemplateColumns, getCells} = table
  const hasBulkActions = Boolean(rowSelection && renderBulkActions)
  const bulkActionsActive = hasBulkActions && selection.selectedCount > 0
  const renderedBulkActions = bulkActionsActive
    ? renderBulkActions?.({
        selectedRows: new Set(selection.selectedRows),
        selectedCount: selection.selectedCount,
        clearSelection: actions.clearSelection,
      })
    : null

  // Rows are memoized, so they need a handler that stays the same between renders.
  // An insertion effect updates it before any layout effect or event can use it, and
  // does not warn during server rendering
  const toggleRowSelectionRef = useRef(actions.toggleRowSelection)
  useInsertionEffect(() => {
    toggleRowSelectionRef.current = actions.toggleRowSelection
  })
  const onToggleRowSelection = useCallback((rowId: DataTableRowId) => {
    toggleRowSelectionRef.current(rowId)
  }, [])

  const renderRow = (row: (typeof bodies)[number]['rows'][number]) => (
    <DataTableRow
      key={`${typeof row.selectionId}:${row.selectionId}`}
      data={row.getValue()}
      rowId={row.selectionId}
      rowIndex={row.index}
      getCells={getCells}
      rowSelection={rowSelection}
      selected={row.selected}
      selectable={row.selectable}
      selectionHeaderId={selection.headerId}
      selectionLabelledBy={row.selectionLabelledBy}
      onToggleSelect={onToggleRowSelection}
    />
  )

  const selectedCountForAnnouncement = rowSelection ? selection.selectedCount : null
  const previousSelectedCount = useRef(selectedCountForAnnouncement)
  const {announce, cancel} = useAnnounce(tableRef, {delayMs: 150})
  useEffect(() => {
    const previous = previousSelectedCount.current
    previousSelectedCount.current = selectedCountForAnnouncement
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Controlled selection changes also need announcements.
    if (selectedCountForAnnouncement === null) {
      cancel()
      return
    }
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Controlled selection changes also need announcements.
    if (previous === null || previous === selectedCountForAnnouncement) {
      return
    }

    // Read committed content: a React element may render no actions.
    const actions = bulkActionsRef.current?.querySelector(`.${classes.Actions}`)
    announce(
      getSelectionAnnouncement({
        selectedCount: selectedCountForAnnouncement,
        bulkActionsAvailable: Boolean(actions && (actions.children.length > 0 || actions.textContent.trim())),
      }),
    )
  }, [selectedCountForAnnouncement, getSelectionAnnouncement, announce, cancel])

  return (
    <Table
      ref={tableRef}
      tabIndex={hasBulkActions ? -1 : undefined}
      aria-labelledby={labelledby}
      aria-describedby={describedby}
      cellPadding={cellPadding}
      gridTemplateColumns={gridTemplateColumns}
    >
      <TableHead>
        <TableRow className={hasBulkActions ? classes.HeaderRow : undefined}>
          {rowSelection ? (
            <TableSelectionHeader
              checkboxRef={selectionCheckboxRef}
              id={selection.headerId}
              selection={selection.allSelected ? 'all' : selection.someSelected ? 'some' : 'none'}
              disabled={selection.selectableCount === 0}
              aria-label="Select rows"
              aria-description={
                selection.selectableCount > 0
                  ? `Select all ${selection.selectableCount} ${selection.selectableCount === 1 ? 'row' : 'rows'}`
                  : undefined
              }
              onToggleSelect={() => {
                actions.toggleAllRows()
              }}
            />
          ) : null}
          {headers.map((header, index) => {
            if (bulkActionsActive) {
              const labelId = typeof header.column.header === 'string' ? undefined : `${bulkActionsId}-column-${index}`
              return (
                <TableHeader
                  key={header.id}
                  id={header.domId}
                  aria-labelledby={labelId}
                  align={header.column.align}
                  aria-sort={
                    header.getSortDirection() === 'ASC'
                      ? 'ascending'
                      : header.getSortDirection() === 'DESC'
                        ? 'descending'
                        : undefined
                  }
                >
                  <span className={classes.ColumnLabel}>
                    {typeof header.column.header === 'string' ? (
                      <VisuallyHidden>{header.column.header}</VisuallyHidden>
                    ) : (
                      <span id={labelId} hidden>
                        {header.column.header()}
                      </span>
                    )}
                  </span>
                </TableHeader>
              )
            }
            if (header.isSortable()) {
              return (
                <TableSortHeader
                  key={header.id}
                  id={header.domId}
                  align={header.column.align}
                  direction={header.getSortDirection()}
                  onToggleSort={() => {
                    const nextDirection: Exclude<SortDirection, 'NONE'> =
                      header.getSortDirection() === 'ASC' ? 'DESC' : 'ASC'
                    actions.sortBy(header)
                    onToggleSort?.(header.id, nextDirection)
                  }}
                >
                  {typeof header.column.header === 'string' ? header.column.header : header.column.header()}
                </TableSortHeader>
              )
            }
            return (
              <TableHeader key={header.id} id={header.domId} align={header.column.align}>
                {typeof header.column.header === 'string' ? header.column.header : header.column.header()}
              </TableHeader>
            )
          })}
        </TableRow>
        {hasBulkActions ? (
          <TableRow className={classes.HeaderRow} aria-hidden={!bulkActionsActive}>
            <VisuallyHidden
              as="td"
              isVisible={bulkActionsActive}
              colSpan={headers.length + 1}
              role="cell"
              className={bulkActionsActive ? classes.BulkActionsCell : undefined}
            >
              <TableSelectionAnnouncementContext.Provider value={true}>
                <TableBulkActions
                  {...bulkActionsProps}
                  ref={bulkActionsRef}
                  selectedCount={selection.selectedCount}
                  onFocusReturn={() => {
                    const target = bulkActionsReturnFocusRef?.current
                    if (target?.isConnected) {
                      target.focus()
                    } else if (selectionCheckboxRef.current && !selectionCheckboxRef.current.disabled) {
                      selectionCheckboxRef.current.focus()
                    } else {
                      tableRef.current?.focus()
                    }
                  }}
                >
                  {renderedBulkActions}
                </TableBulkActions>
              </TableSelectionAnnouncementContext.Provider>
            </VisuallyHidden>
          </TableRow>
        ) : null}
      </TableHead>
      {bodies.map(body =>
        body.type === 'row-group' ? (
          <TableGroup
            key={body.key}
            id={body.id}
            label={body.label}
            rowCount={body.rows.length}
            getRowCountLabel={getGroupRowCountLabel}
            colSpan={headers.length + (rowSelection ? 1 : 0)}
            aria-label={body['aria-label']}
            collapsible={collapsibleGroups}
            expanded={body.expanded}
            selection={rowSelection && collapsibleGroups ? body.selection : undefined}
            selectionDisabled={!body.selectable}
            onToggleSelect={() => {
              actions.toggleGroupSelection(body)
            }}
            onExpandedChange={() => {
              actions.toggleGroupExpansion(body)
            }}
          >
            {body.rows.map(renderRow)}
          </TableGroup>
        ) : (
          <TableBody key={body.key}>{body.rows.map(renderRow)}</TableBody>
        ),
      )}
    </Table>
  )
}

interface DataTableCellContentProps<Data extends UniqueRow> {
  column: Column<Data>
  data: Data
}

function DataTableCellContentImplementation<Data extends UniqueRow>({column, data}: DataTableCellContentProps<Data>) {
  return <>{column.renderCell?.(data)}</>
}

// Hooks called by `renderCell` belong to this component, so the row can skip it
const DataTableCellContent = memo(DataTableCellContentImplementation) as typeof DataTableCellContentImplementation

interface DataTableRowProps<Data extends UniqueRow> {
  data: Data
  rowId: DataTableRowId
  rowIndex: number
  getCells: (row: Data, rowId: DataTableRowId, rowIndex: number) => Array<Cell<Data>>
  rowSelection: boolean
  selected: boolean
  selectable: boolean
  selectionHeaderId: string
  selectionLabelledBy: string | undefined
  onToggleSelect: (rowId: DataTableRowId) => void
}

function DataTableRowImplementation<Data extends UniqueRow>({
  data,
  rowId,
  rowIndex,
  getCells,
  rowSelection,
  selected,
  selectable,
  selectionHeaderId,
  selectionLabelledBy,
  onToggleSelect,
}: DataTableRowProps<Data>) {
  return (
    <TableRow>
      {rowSelection ? (
        <TableRowSelection
          selected={selected}
          disabled={!selectable}
          headers={selectionHeaderId}
          aria-label={selectionLabelledBy ? undefined : `Select row ${rowId}`}
          aria-labelledby={selectionLabelledBy}
          onToggleSelect={() => {
            onToggleSelect(rowId)
          }}
        />
      ) : null}
      {getCells(data, rowId, rowIndex).map(cell => (
        <TableCell
          key={cell.id}
          id={cell.domId}
          scope={cell.rowHeader ? 'row' : undefined}
          align={cell.column.align}
          headers={cell.headers}
        >
          {cell.column.renderCell ? (
            <DataTableCellContent column={cell.column} data={data} />
          ) : (
            (cell.getValue() as ReactNode)
          )}
        </TableCell>
      ))}
    </TableRow>
  )
}

// Every prop is a primitive or keeps its identity between renders, so selecting
// one row does not render the others
const DataTableRow = memo(DataTableRowImplementation) as typeof DataTableRowImplementation

const DataTable = DataTableImplementation as DataTableComponent

export {DataTable}
