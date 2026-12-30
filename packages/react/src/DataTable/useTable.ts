import {useCallback, useId, useState} from 'react'
import type {Column} from './column'
import type {DataTableData, DataTableRowGroup, DataTableRowId, UniqueRow} from './row'
import {DEFAULT_SORT_DIRECTION, SortDirection, transition, strategies} from './sorting'
import type {ObjectPathValue} from './utils'
import {useControllableState} from '../hooks/useControllableState'
import {useIsClientRender} from '../internal/hooks/useIsClientRender'

interface TableConfig<Data extends UniqueRow> {
  columns: Array<Column<Data>>
  data: DataTableData<Data>
  initialSortColumn?: string | number
  initialSortDirection?: Exclude<SortDirection, 'NONE'>
  externalSorting?: boolean
  getRowId: (rowData: Data) => DataTableRowId
  rowSelection?: boolean
  selectedRows?: ReadonlySet<DataTableRowId>
  defaultSelectedRows?: ReadonlySet<DataTableRowId>
  onSelectionChange?: ({selectedRows}: {selectedRows: Set<DataTableRowId>}) => void
  isRowSelectable?: (row: Data) => boolean
  collapsibleGroups?: boolean
  expandedGroups?: ReadonlySet<DataTableRowId>
  defaultExpandedGroups?: ReadonlySet<DataTableRowId>
  onExpandedGroupsChange?: ({expandedGroups}: {expandedGroups: Set<DataTableRowId>}) => void
}

interface Table<Data extends UniqueRow> {
  headers: Array<Header<Data>>
  bodies: Array<RowBody<Data> | RowGroup<Data>>
  actions: {
    sortBy: (header: Header<Data>) => void
    toggleRowSelection: (rowId: DataTableRowId) => void
    toggleAllRows: () => void
    toggleGroupSelection: (group: RowGroup<Data>) => void
    toggleGroupExpansion: (group: RowGroup<Data>) => void
    clearSelection: () => void
  }
  selection: {
    headerId: string
    selectedRows: Set<DataTableRowId>
    allSelected: boolean
    someSelected: boolean
    selectableCount: number
    selectedCount: number
  }
  gridTemplateColumns: React.CSSProperties['gridTemplateColumns']
  /**
   * Get the cells for a row. This only changes when the columns or the table
   * structure change, so that memoized rows can depend on it.
   */
  getCells: (row: Data, rowId: DataTableRowId, rowIndex: number) => Array<Cell<Data>>
}

interface Header<Data extends UniqueRow> {
  id: string
  domId: string | undefined
  column: Column<Data>
  isSortable: () => boolean
  getSortDirection: () => SortDirection | Exclude<SortDirection, 'NONE'>
}

interface Row<Data extends UniqueRow> {
  type: 'row'
  id: DataTableRowId
  index: number
  selectionId: DataTableRowId
  selectionLabelledBy: string | undefined
  selected: boolean
  selectable: boolean
  getValue: () => Data
}

interface RowGroup<Data extends UniqueRow> {
  type: 'row-group'
  key: string
  id: string | number
  label: string
  rows: Array<Row<Data>>
  expanded: boolean
  selection: 'all' | 'some' | 'none'
  selectable: boolean
  'aria-label'?: string
}

interface RowBody<Data extends UniqueRow> {
  type: 'row-body'
  key: string
  rows: Array<Row<Data>>
}

export interface Cell<Data extends UniqueRow> {
  id: string
  domId: string | undefined
  headers: string | undefined
  column: Column<Data>
  getValue: () => Data[keyof Data]
  rowHeader: boolean
}

type ColumnSortState = {id: string | number; direction: Exclude<SortDirection, 'NONE'>} | null

export function useTable<Data extends UniqueRow>({
  columns,
  data,
  initialSortColumn,
  initialSortDirection,
  externalSorting,
  getRowId,
  rowSelection = false,
  selectedRows: controlledSelectedRows,
  defaultSelectedRows,
  onSelectionChange,
  isRowSelectable,
  collapsibleGroups = false,
  expandedGroups: controlledExpandedGroups,
  defaultExpandedGroups,
  onExpandedGroupsChange,
}: TableConfig<Data>): Table<Data> {
  const tableId = useId()
  const isClientRender = useIsClientRender()
  const [sortByColumn, setSortByColumn] = useState<ColumnSortState>(() => {
    return getInitialSortState(columns, initialSortColumn, initialSortDirection)
  })
  const [rowOrder, setRowOrder] = useState<DataTableData<Data>>(() => {
    if (!isClientRender || externalSorting || sortByColumn === null) {
      return data
    }
    return getSortedRowOrder(data, columns, sortByColumn)
  })
  const [prevIsClientRender, setPrevIsClientRender] = useState(isClientRender)
  const [prevData, setPrevData] = useState(data)
  const [prevColumns, setPrevColumns] = useState(columns)
  const [selectedRows, setSelectedRows] = useControllableState<ReadonlySet<DataTableRowId>>({
    name: 'DataTable selectedRows',
    value: controlledSelectedRows,
    defaultValue: () => defaultSelectedRows ?? new Set<DataTableRowId>(),
    onChange: nextSelectedRows => {
      onSelectionChange?.({selectedRows: new Set(nextSelectedRows)})
    },
  })
  const {gridTemplateColumns} = useTableLayout(columns, rowSelection)
  const [expandedGroups, setExpandedGroups] = useControllableState<ReadonlySet<DataTableRowId>>({
    name: 'DataTable expandedGroups',
    value: controlledExpandedGroups,
    defaultValue: () => defaultExpandedGroups ?? new Set(data.filter(isDataTableRowGroup).map(group => group.groupId)),
    onChange: nextExpandedGroups => {
      onExpandedGroupsChange?.({expandedGroups: new Set(nextExpandedGroups)})
    },
  })

  // Reset the `sortByColumn` state if the columns change and that column is no
  // longer provided
  if (columns !== prevColumns) {
    setPrevColumns(columns)
    if (sortByColumn) {
      const column = columns.find(column => {
        const id = column.id ?? column.field
        return sortByColumn.id === id
      })
      if (!column) {
        setSortByColumn(null)
      }
    }
  }

  const hasGroups = rowOrder.some(isDataTableRowGroup)
  const headers = columns.map((column, index) => {
    const id = column.id ?? column.field
    if (id === undefined) {
      throw new Error(`Expected either an \`id\` or \`field\` to be defined for a Column`)
    }

    const sortable = column.sortBy !== undefined && column.sortBy !== false
    return {
      id,
      domId: hasGroups ? getColumnHeaderId(tableId, index) : undefined,
      column,
      isSortable() {
        return sortable
      },
      getSortDirection() {
        if (sortByColumn && sortByColumn.id === id) {
          return sortByColumn.direction
        }
        return SortDirection.NONE
      },
    }
  })

  // The server and the browser may order text differently, so the rows keep the
  // order of `data` until hydration is done and are sorted in the next render
  if (isClientRender !== prevIsClientRender) {
    setPrevIsClientRender(isClientRender)
    updateRowOrder(rowOrder, sortByColumn)
  }

  // Update the row order and apply the current sort column to the incoming data
  if (data !== prevData) {
    setPrevData(data)
    updateRowOrder(data, sortByColumn)
  }

  /**
   * Sort the input row data by the given header
   */
  function sortBy(header: Header<Data>) {
    const sortState = {
      id: header.id,
      direction:
        sortByColumn && sortByColumn.id === header.id ? transition(sortByColumn.direction) : DEFAULT_SORT_DIRECTION,
    }
    setSortByColumn(sortState)
    updateRowOrder(rowOrder, sortState)
  }

  function updateRowOrder(rows: DataTableData<Data>, state: ColumnSortState) {
    if (externalSorting || state === null) {
      setRowOrder(rows)
    } else {
      const sortedRows = getSortedRowOrder(rows, columns, state)
      setRowOrder(sortedRows)
    }
  }

  function createRow(row: Data, rowIndex: number): Row<Data> {
    const rowId = getRowId(row)
    const rowHeaderIds = hasGroups || rowSelection ? getRowHeaderIds(columns, tableId, rowIndex) : []
    const selectable = rowSelection && (isRowSelectable?.(row) ?? true)
    return {
      type: 'row',
      id: `${rowId}`,
      index: rowIndex,
      selectionId: rowId,
      selectionLabelledBy: rowHeaderIds.length > 0 ? rowHeaderIds.join(' ') : undefined,
      selected: selectable && selectedRows.has(rowId),
      selectable,
      getValue() {
        return row
      },
    }
  }

  const getCells = useCallback(
    (row: Data, rowId: DataTableRowId, rowIndex: number): Array<Cell<Data>> => {
      const rowHeaderIds = hasGroups ? getRowHeaderIds(columns, tableId, rowIndex) : []
      return columns.map((column, index) => {
        const columnId = column.id ?? column.field
        const headerId = getColumnHeaderId(tableId, index)
        const rowHeader = column.rowHeader ?? false
        return {
          id: `${rowId}:${columnId}`,
          domId: (hasGroups || rowSelection) && rowHeader ? getRowHeaderId(tableId, rowIndex, index) : undefined,
          headers: hasGroups ? (rowHeader ? [headerId] : [...rowHeaderIds, headerId]).join(' ') : undefined,
          column,
          rowHeader,
          getValue() {
            if (column.field !== undefined) {
              return get(row, column.field)
            }
            throw new Error(`Unable to get value for column header ${columnId}`)
          },
        }
      })
    },
    [columns, hasGroups, rowSelection, tableId],
  )

  const bodies: Table<Data>['bodies'] = []
  let rowIndex = 0
  let body: RowBody<Data> = {type: 'row-body', key: 'rows:start', rows: []}
  for (const item of rowOrder) {
    if (isDataTableRowGroup(item)) {
      if (body.rows.length > 0) {
        bodies.push(body)
      }
      const groupStartIndex = rowIndex
      const rows = item.rows.map((row, index) => createRow(row, groupStartIndex + index))
      const selectableRows = rows.filter(row => row.selectable)
      bodies.push({
        type: 'row-group',
        key: `group:${typeof item.groupId}:${item.groupId}`,
        id: item.groupId,
        label: item.label,
        rows,
        expanded: !collapsibleGroups || expandedGroups.has(item.groupId),
        selection:
          selectableRows.length > 0 && selectableRows.every(row => row.selected)
            ? 'all'
            : selectableRows.some(row => row.selected)
              ? 'some'
              : 'none',
        selectable: selectableRows.length > 0,
        'aria-label': item['aria-label'],
      })
      rowIndex += item.rows.length
      body = {type: 'row-body', key: `rows:after:${typeof item.groupId}:${item.groupId}`, rows: []}
    } else {
      body.rows.push(createRow(item, rowIndex))
      rowIndex += 1
    }
  }
  if (body.rows.length > 0 || bodies.length === 0) {
    bodies.push(body)
  }
  const allRows = bodies.flatMap(body => body.rows)
  const selectableRows = allRows.filter(row => row.selectable)
  const effectiveSelectedRows = new Set(selectableRows.filter(row => row.selected).map(row => row.selectionId))
  const selectedCount = effectiveSelectedRows.size
  const selectableCount = selectableRows.length
  const allSelected = selectableCount > 0 && selectedCount === selectableCount
  const someSelected = selectedCount > 0 && !allSelected

  function toggleRowSelection(rowId: DataTableRowId) {
    if (!selectableRows.some(row => row.selectionId === rowId)) {
      return
    }

    const nextSelectedRows = new Set(selectedRows)
    if (nextSelectedRows.has(rowId)) {
      nextSelectedRows.delete(rowId)
    } else {
      nextSelectedRows.add(rowId)
    }
    setSelectedRows(nextSelectedRows)
  }

  function toggleAllRows() {
    toggleRowsSelection(selectableRows, allSelected)
  }

  function toggleGroupSelection(group: RowGroup<Data>) {
    toggleRowsSelection(
      group.rows.filter(row => row.selectable),
      group.selection === 'all',
    )
  }

  function toggleRowsSelection(rows: Array<Row<Data>>, allSelected: boolean) {
    if (rows.length === 0) {
      return
    }

    const nextSelectedRows = new Set(selectedRows)
    for (const row of rows) {
      if (allSelected) {
        nextSelectedRows.delete(row.selectionId)
      } else {
        nextSelectedRows.add(row.selectionId)
      }
    }
    setSelectedRows(nextSelectedRows)
  }

  function toggleGroupExpansion(group: RowGroup<Data>) {
    if (!collapsibleGroups) {
      return
    }
    const nextExpandedGroups = new Set(expandedGroups)
    if (nextExpandedGroups.has(group.id)) {
      nextExpandedGroups.delete(group.id)
    } else {
      nextExpandedGroups.add(group.id)
    }
    setExpandedGroups(nextExpandedGroups)
  }

  return {
    headers,
    actions: {
      sortBy,
      toggleRowSelection,
      toggleAllRows,
      toggleGroupSelection,
      toggleGroupExpansion,
      clearSelection: () => {
        setSelectedRows(new Set<DataTableRowId>())
      },
    },
    selection: {
      headerId: `${tableId}-selection-column`,
      selectedRows: effectiveSelectedRows,
      allSelected,
      someSelected,
      selectableCount,
      selectedCount,
    },
    gridTemplateColumns,
    getCells,
    bodies,
  }
}

function getColumnHeaderId(tableId: string, columnIndex: number) {
  return `${tableId}-column-${columnIndex}`
}

function getRowHeaderId(tableId: string, rowIndex: number, columnIndex: number) {
  return `${tableId}-row-${rowIndex}-header-${columnIndex}`
}

function getRowHeaderIds<Data extends UniqueRow>(columns: Array<Column<Data>>, tableId: string, rowIndex: number) {
  return columns.flatMap((column, index) => (column.rowHeader ? [getRowHeaderId(tableId, rowIndex, index)] : []))
}

/**
 * Blank values are ordered last regardless of the sort direction.
 */
function getSortedRowOrder<Data extends UniqueRow>(
  currentRowOrder: DataTableData<Data>,
  columns: Array<Column<Data>>,
  state: Exclude<ColumnSortState, null>,
): DataTableData<Data> {
  const column = columns.find(column => {
    return (column.id ?? column.field) === state.id
  })
  if (!column) {
    throw new Error(`Unable to find column with id: ${state.id}`)
  }

  if (column.sortBy === false || column.sortBy === undefined) {
    throw new Error(`The column with id: ${state.id} is not sortable`)
  }

  const sortMethod =
    column.sortBy === true
      ? strategies.basic
      : typeof column.sortBy === 'string'
        ? strategies[column.sortBy]
        : column.sortBy

  const sortData = (rows: Array<Data>) => {
    return rows.slice().sort((a, b) => {
      // Custom sort functions operate on the row versus the field
      if (typeof column.sortBy === 'function') {
        if (state.direction === SortDirection.ASC) {
          // @ts-ignore todo
          return sortMethod(a, b)
        }
        // @ts-ignore todo
        return sortMethod(b, a)
      }

      if (column.field === undefined) {
        return 0
      }

      const valueA = get(a, column.field)
      const valueB = get(b, column.field)

      const valueAIsBlank = isBlankValue(valueA)
      const valueBIsBlank = isBlankValue(valueB)

      if (!valueAIsBlank && !valueBIsBlank) {
        if (state.direction === SortDirection.ASC) {
          // @ts-ignore todo
          return sortMethod(valueA, valueB)
        }
        // @ts-ignore todo
        return sortMethod(valueB, valueA)
      }

      if (!valueAIsBlank) {
        return -1
      }

      if (!valueBIsBlank) {
        return 1
      }
      return 0
    })
  }

  const sorted: DataTableData<Data> = []
  let ungroupedRows: Array<Data> = []

  function appendUngroupedRows() {
    for (const row of sortData(ungroupedRows)) {
      sorted.push(row)
    }
    ungroupedRows = []
  }

  for (const item of currentRowOrder) {
    if (isDataTableRowGroup(item)) {
      appendUngroupedRows()
      sorted.push({...item, rows: sortData(item.rows)})
    } else {
      ungroupedRows.push(item)
    }
  }
  appendUngroupedRows()
  return sorted
}

function isDataTableRowGroup<Data extends UniqueRow>(
  item: Data | DataTableRowGroup<Data>,
): item is DataTableRowGroup<Data> {
  return 'groupId' in item && 'rows' in item && Array.isArray(item.rows)
}

function getInitialSortState<Data extends UniqueRow>(
  columns: Array<Column<Data>>,
  initialSortColumn?: string | number,
  initialSortDirection?: Exclude<SortDirection, 'NONE'>,
) {
  if (initialSortColumn !== undefined) {
    // A field may repeat the id of another column, so a matching id wins
    const column =
      columns.find(column => (column.id ?? column.field) === initialSortColumn) ??
      columns.find(column => column.field === initialSortColumn)

    if (column === undefined) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `Warning: Unable to find a column with id or field set to: ${initialSortColumn}. Please provide a value to \`initialSortColumn\` which corresponds to a \`id\` or \`field\` value in a column.`,
        )
      }
      return null
    }

    if (column.sortBy === false || column.sortBy === undefined) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `Warning: The column specified by initialSortColumn={${initialSortColumn}} is not sortable. Please set \`sortBy\` to true or provide a sort strategy.`,
        )
      }
      return null
    }

    return {
      id: column.id ?? column.field ?? `${initialSortColumn}`,
      direction: initialSortDirection ?? DEFAULT_SORT_DIRECTION,
    }
  }

  if (initialSortDirection !== undefined) {
    const column = columns.find(column => {
      return column.sortBy !== false && column.sortBy !== undefined
    })

    if (!column) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `Warning: An initialSortDirection value was provided but no columns are sortable. Please set \`sortBy\` to true or provide a sort strategy to a column.`,
        )
      }
      return null
    }

    const id = column.id ?? column.field
    if (id === undefined) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `Warning: Unable to find an \`id\` or \`field\` for the column: ${column}. Please set one of these properties on the column.`,
        )
      }
      return null
    }

    return {
      id,
      direction: initialSortDirection,
    }
  }

  return null
}

export function useTableLayout<Data extends UniqueRow>(
  columns: Array<Column<Data>>,
  rowSelection = false,
): {gridTemplateColumns: string} {
  return {
    gridTemplateColumns: [...(rowSelection ? ['min-content'] : []), ...getGridTemplateFromColumns(columns)].join(' '),
  }
}

export function getGridTemplateFromColumns<Data extends UniqueRow>(columns: Array<Column<Data>>): string[] {
  return columns.map(column => {
    const columnWidth = column.width ?? 'grow'
    let minWidth = 'auto'
    let maxWidth = '1fr'

    if (columnWidth === 'auto') {
      maxWidth = 'auto'
    }

    // Setting a min-width of 'max-content' ensures that the column will grow to fit the widest cell's content.
    // However, If the column has a max width, we can't set the min width to `max-content` because
    // the widest cell's content might overflow the container.
    if (columnWidth === 'grow' && !column.maxWidth) {
      minWidth = 'max-content'
    }

    // Column widths set to "growCollapse" don't need a min width unless one is explicitly provided.
    if (columnWidth === 'growCollapse') {
      minWidth = '0'
    }

    // If a consumer passes `minWidth` or `maxWidth`, we need to override whatever we set above.
    if (column.minWidth) {
      minWidth = typeof column.minWidth === 'number' ? `${column.minWidth}px` : column.minWidth
    }

    if (column.maxWidth) {
      maxWidth = typeof column.maxWidth === 'number' ? `${column.maxWidth}px` : column.maxWidth
    }

    // If a consumer is passing one of the shorthand widths or doesn't pass a width at all, we use the
    // min and max width calculated above to create a minmax() column template value.
    if (typeof columnWidth !== 'number' && ['grow', 'growCollapse', 'auto'].includes(columnWidth)) {
      return minWidth === maxWidth ? minWidth : `minmax(${minWidth}, ${maxWidth})`
    }

    // If we reach this point, the consumer is passing an explicit width value.
    return typeof columnWidth === 'number' ? `${columnWidth}px` : columnWidth
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function get<ObjectType extends Record<string, any>, Path extends string | number>(
  object: ObjectType,
  path: Path,
): ObjectPathValue<ObjectType, Path> {
  return String(path)
    .split('.')
    .reduce<ObjectPathValue<ObjectType, Path>>((value, key) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (value as any)?.[key]
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }, object as any)
}

function isBlankValue(value: unknown): value is null | undefined | '' {
  return value === null || value === undefined || value === ''
}
