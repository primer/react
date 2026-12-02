import {useId, useRef, type ReactElement, type ReactNode, type RefObject} from 'react'
import type {Column} from './column'
import {useTable} from './useTable'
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
import classes from './TableBulkActions.module.css'
import VisuallyHidden from '../_VisuallyHidden'

export interface DataTableBulkActionsContext {
  selectedRows: ReadonlySet<DataTableRowId>
  selectedCount: number
  clearSelection: () => void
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
   * correspond
   */
  columns: Array<Column<Data>>

  /**
   * Provide the id or field of the column by which the table is sorted. When
   * using this `prop`, the input data must be sorted by this column in
   * ascending order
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
   * Localize the bulk-action group name and the selected-count announcement,
   * including zero.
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
   * display order.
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
   * display order.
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
  const {headers, bodies, actions, selection, gridTemplateColumns} = table
  const hasBulkActions = Boolean(rowSelection && renderBulkActions)
  const bulkActionsActive = hasBulkActions && selection.selectedCount > 0

  const renderRow = (row: (typeof bodies)[number]['rows'][number]) => (
    <TableRow key={`${typeof row.selectionId}:${row.selectionId}`}>
      {rowSelection ? (
        <TableRowSelection
          selected={row.selected}
          disabled={!row.selectable}
          headers={selection.headerId}
          aria-label={row.selectionLabelledBy ? undefined : `Select row ${row.selectionId}`}
          aria-labelledby={row.selectionLabelledBy}
          onToggleSelect={() => {
            actions.toggleRowSelection(row)
          }}
        />
      ) : null}
      {row.getCells().map(cell => (
        <TableCell
          key={cell.id}
          id={cell.domId}
          scope={cell.rowHeader ? 'row' : undefined}
          align={cell.column.align}
          headers={cell.headers}
        >
          {cell.column.renderCell ? cell.column.renderCell(row.getValue()) : (cell.getValue() as ReactNode)}
        </TableCell>
      ))}
    </TableRow>
  )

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
          <TableRow className={classes.HeaderRow}>
            <VisuallyHidden
              as="td"
              isVisible={bulkActionsActive}
              colSpan={headers.length + 1}
              role="cell"
              className={bulkActionsActive ? classes.BulkActionsCell : undefined}
            >
              <TableBulkActions
                {...bulkActionsProps}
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
                {bulkActionsActive
                  ? renderBulkActions?.({
                      selectedRows: new Set(selection.selectedRows),
                      selectedCount: selection.selectedCount,
                      clearSelection: actions.clearSelection,
                    })
                  : null}
              </TableBulkActions>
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

const DataTable = DataTableImplementation as DataTableComponent

export {DataTable}
