import {SortAscIcon, SortDescIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import React, {type JSX, useContext} from 'react'
import Text from '../Text'
import VisuallyHidden from '../_VisuallyHidden'
import type {Column, CellAlignment} from './column'
import type {UniqueRow} from './row'
import {SortDirection} from './sorting'
import {useTableLayout} from './useTable'
import {SkeletonText} from '../SkeletonText'
import {ScrollableRegion} from '../ScrollableRegion'
import {Button} from '../internal/components/ButtonReset'
import Checkbox from '../Checkbox'
import {TableGroupContext} from './TableGroupContext'
import classes from './Table.module.css'
import type {PolymorphicProps} from '../utils/modern-polymorphic'

// ----------------------------------------------------------------------------
// Table
// ----------------------------------------------------------------------------

export type TableProps = React.ComponentPropsWithoutRef<'table'> & {
  /**
   * Provide an id to an element which uniquely describes this table
   */
  'aria-describedby'?: string

  /**
   * Provide an id to an element which uniquely labels this table
   */
  'aria-labelledby'?: string

  /**
   * Column width definitions
   */
  gridTemplateColumns?: React.CSSProperties['gridTemplateColumns']

  /**
   * Specify the amount of space that should be available around the contents of
   * a cell
   *
   * @default 'normal'
   */
  cellPadding?: 'condensed' | 'normal' | 'spacious'
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(function Table(
  {'aria-labelledby': labelledby, cellPadding = 'normal', className, gridTemplateColumns, ...rest},
  ref,
) {
  const inheritedGroup = useContext(TableGroupContext)
  const table = (
    // TODO update type to be non-optional in next major release
    // @ts-expect-error this type should be required in the next major version
    <ScrollableRegion
      aria-labelledby={labelledby}
      className={clsx('TableOverflowWrapper', classes.TableOverflowWrapper)}
    >
      <table
        {...rest}
        aria-labelledby={labelledby}
        data-cell-padding={cellPadding}
        className={clsx(className, 'Table', classes.Table)}
        role="table"
        ref={ref}
        style={{'--grid-template-columns': gridTemplateColumns} as React.CSSProperties}
        data-component="Table"
      />
    </ScrollableRegion>
  )

  return inheritedGroup ? <TableGroupContext.Provider value={undefined}>{table}</TableGroupContext.Provider> : table
})

// ----------------------------------------------------------------------------
// TableHead
// ----------------------------------------------------------------------------

export type TableHeadProps = React.ComponentPropsWithoutRef<'thead'>

function TableHead({children, className, ...rest}: TableHeadProps) {
  return (
    // We need to explicitly pass this role because some ATs and browsers drop table semantics
    // when we use `display: contents` or `display: grid` in the table
    <thead
      {...rest}
      className={clsx('TableHead', classes.TableHead, className)}
      role="rowgroup"
      data-component="Table.Head"
    >
      {children}
    </thead>
  )
}

// ----------------------------------------------------------------------------
// TableBody
// ----------------------------------------------------------------------------

export type TableBodyProps = React.ComponentPropsWithoutRef<'tbody'>

function TableBody({children, className, ...rest}: TableBodyProps) {
  return (
    // We need to explicitly pass this role because some ATs and browsers drop table semantics
    // when we use `display: contents` or `display: grid` in the table
    <tbody
      {...rest}
      className={clsx('TableBody', classes.TableBody, className)}
      role="rowgroup"
      data-component="Table.Body"
    >
      {children}
    </tbody>
  )
}

// ----------------------------------------------------------------------------
// TableHeader
// ----------------------------------------------------------------------------

export type TableHeaderProps = Omit<React.ComponentPropsWithoutRef<'th'>, 'align'> & {
  /**
   * The horizontal alignment of the cell's content
   */
  align?: CellAlignment
}

function TableHeader({align, className, children, ...rest}: TableHeaderProps) {
  return (
    <th
      data-component="Table.Header"
      {...rest}
      className={clsx('TableHeader', className, classes.TableHeader)}
      role="columnheader"
      scope="col"
      data-cell-align={align}
    >
      {children}
    </th>
  )
}

type TableSortHeaderProps = TableHeaderProps & {
  /**
   * Specify the sort direction for the TableHeader
   */
  direction: SortDirection

  /**
   * Provide a handler that is called when the sortable TableHeader is
   * interacted with via a click or keyboard interaction
   */
  onToggleSort: () => void
}

function TableSortHeader({align, children, direction, onToggleSort, ...rest}: TableSortHeaderProps) {
  const ariaSort = direction === 'DESC' ? 'descending' : direction === 'ASC' ? 'ascending' : undefined
  const sortAction = direction === SortDirection.ASC ? 'Sort descending' : 'Sort ascending'

  return (
    <TableHeader {...rest} aria-sort={ariaSort} align={align} data-component="Table.SortHeader">
      <Button
        type="button"
        className={clsx('TableSortButton', classes.TableSortButton)}
        data-component="Table.SortHeader.Button"
        aria-description={sortAction}
        onClick={() => {
          onToggleSort()
        }}
      >
        {children}
        {direction === SortDirection.NONE || direction === SortDirection.ASC ? (
          <>
            <SortAscIcon
              className={clsx(
                'TableSortIcon',
                'TableSortIcon--ascending',
                classes.TableSortIcon,
                classes['TableSortIcon--ascending'],
              )}
            />
          </>
        ) : null}
        {direction === SortDirection.DESC ? (
          <SortDescIcon
            className={clsx(
              'TableSortIcon',
              'TableSortIcon--descending',
              classes.TableSortIcon,
              classes['TableSortIcon--descending'],
            )}
          />
        ) : null}
      </Button>
    </TableHeader>
  )
}

// ----------------------------------------------------------------------------
// TableSelectionHeader
// ----------------------------------------------------------------------------

export type TableSelectionHeaderProps = Omit<
  React.ComponentPropsWithoutRef<'th'>,
  'align' | 'children' | 'onChange'
> & {
  /**
   * Whether all, some, or none of the selectable rows are selected.
   */
  selection: 'all' | 'some' | 'none'

  /**
   * Whether row selection is unavailable.
   */
  disabled?: boolean

  /**
   * Requests toggling selection for all selectable rows.
   */
  onToggleSelect?: () => void

  /**
   * Forwards a ref to the selection checkbox.
   */
  checkboxRef?: React.Ref<HTMLInputElement>

  /**
   * Provides an accessible name for the selection checkbox.
   *
   * @default 'Select rows'
   */
  'aria-label'?: string

  /**
   * Describes the select-all scope for the selection checkbox, for example
   * "Select all 10 rows".
   */
  'aria-description'?: string
}

function TableSelectionHeader({
  selection,
  checkboxRef,
  className,
  disabled,
  onToggleSelect,
  'aria-label': ariaLabel = 'Select rows',
  'aria-description': ariaDescription,
  ...rest
}: TableSelectionHeaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  React.useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(checkboxRef, () => inputRef.current, [])

  return (
    <TableHeader
      {...rest}
      className={clsx(className, classes.TableSelectionHeader)}
      data-component="Table.SelectionHeader"
    >
      <Checkbox
        ref={inputRef}
        checked={selection === 'all'}
        indeterminate={selection === 'some'}
        disabled={disabled}
        onChange={() => onToggleSelect?.()}
        aria-label={ariaLabel}
        aria-description={ariaDescription}
      />
    </TableHeader>
  )
}

// ----------------------------------------------------------------------------
// TableRow
// ----------------------------------------------------------------------------

export type TableRowProps = React.ComponentPropsWithoutRef<'tr'>

function TableRow({children, className, ...rest}: TableRowProps) {
  return (
    <tr {...rest} className={clsx('TableRow', classes.TableRow, className)} role="row" data-component="Table.Row">
      {children}
    </tr>
  )
}

// ----------------------------------------------------------------------------
// TableCell
// ----------------------------------------------------------------------------

export type TableCellProps = Omit<React.ComponentPropsWithoutRef<'td'>, 'align'> & {
  /**
   * The horizontal alignment of the cell's content
   */
  align?: CellAlignment

  /**
   * Provide the scope for a table cell, useful for defining a row header using
   * `scope="row"`
   */
  scope?: 'row'
}

function TableCell({align, className, children, scope, headers, ...rest}: TableCellProps) {
  const BaseComponent = scope ? 'th' : 'td'
  const role = scope ? 'rowheader' : 'cell'

  const group = useContext(TableGroupContext)
  const resolvedHeaders = [group?.headerId, headers].filter(Boolean).join(' ') || undefined

  return (
    <BaseComponent
      {...rest}
      className={clsx('TableCell', className, classes.TableCell)}
      scope={scope}
      role={role}
      data-cell-align={align}
      data-component="Table.Cell"
      headers={resolvedHeaders}
    >
      {children}
    </BaseComponent>
  )
}

// ----------------------------------------------------------------------------
// TableRowSelection
// ----------------------------------------------------------------------------

export type TableRowSelectionProps = Omit<React.ComponentPropsWithoutRef<'td'>, 'align' | 'children' | 'onChange'> & {
  /**
   * Whether the row is selected.
   */
  selected: boolean

  /**
   * Whether the row cannot be selected.
   */
  disabled?: boolean

  /**
   * Requests toggling selection for the row.
   */
  onToggleSelect?: () => void

  /**
   * Forwards a ref to the row selection checkbox.
   */
  checkboxRef?: React.Ref<HTMLInputElement>

  /**
   * Names the row checkbox when `aria-labelledby` is not provided.
   *
   * @default 'Select row'
   */
  'aria-label'?: string

  /**
   * References the row header or headers that label the checkbox. The
   * selection action is automatically prepended to the referenced labels.
   */
  'aria-labelledby'?: string
}

function TableRowSelection({
  selected,
  checkboxRef,
  className,
  disabled,
  headers,
  onToggleSelect,
  'aria-label': ariaLabel = 'Select row',
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: TableRowSelectionProps) {
  const actionLabelId = React.useId()
  const group = useContext(TableGroupContext)
  const resolvedHeaders = [group?.headerId, headers].filter(Boolean).join(' ') || undefined

  return (
    <td
      {...rest}
      className={clsx(className, classes.TableCell, classes.TableRowSelection)}
      role="cell"
      headers={resolvedHeaders}
      data-component="Table.RowSelection"
    >
      {ariaLabelledBy ? <VisuallyHidden id={actionLabelId}>Select</VisuallyHidden> : null}
      <Checkbox
        ref={checkboxRef}
        checked={selected}
        disabled={disabled}
        onChange={() => onToggleSelect?.()}
        aria-label={ariaLabelledBy ? undefined : ariaLabel}
        aria-labelledby={ariaLabelledBy ? `${actionLabelId} ${ariaLabelledBy}` : undefined}
      />
    </td>
  )
}

type TableCellPlaceholderProps = React.PropsWithChildren

function TableCellPlaceholder({children}: TableCellPlaceholderProps) {
  return (
    <Text className={classes.PlaceholderText} data-component="Table.CellPlaceholder">
      {children}
    </Text>
  )
}

// ----------------------------------------------------------------------------
// TableContainer
// ----------------------------------------------------------------------------
export type TableContainerProps<As extends React.ElementType = 'div'> = PolymorphicProps<As, 'div'> &
  React.PropsWithChildren

function TableContainer<As extends React.ElementType = 'div'>({
  children,
  className,
  as,
  ...rest
}: TableContainerProps<As>) {
  const Component = as || 'div'
  return (
    <Component {...rest} className={clsx(className, classes.TableContainer)} data-component="Table.Container">
      {children}
    </Component>
  )
}

export type TableTitleProps = React.PropsWithChildren<
  {
    /**
     * Provide an alternate element or component to use as the container for
     * `TableTitle`. This is useful when specifying markup that is more
     * semantic for your use-case, such as a heading tag.
     *
     * @default 'h2'
     */
    as?: keyof JSX.IntrinsicElements | React.ComponentType

    /**
     * Provide a unique id for the table title. This should be used along with
     * `aria-labelledby` on `DataTable`
     */
    id: string
  } & React.HTMLAttributes<HTMLElement> &
    React.RefAttributes<HTMLElement>
>

const TableTitle = React.forwardRef<HTMLElement, TableTitleProps>(function TableTitle(
  {as: Component = 'h2', children, className, id, ...rest},
  ref,
) {
  const BaseComponent = Component as React.ElementType
  return (
    <BaseComponent
      {...rest}
      className={clsx('TableTitle', classes.TableTitle, className)}
      id={id}
      ref={ref}
      data-component="Table.Title"
    >
      {children}
    </BaseComponent>
  )
})

export type TableSubtitleProps = React.PropsWithChildren<
  {
    /**
     * Provide an alternate element or component to use as the container for
     * `TableSubtitle`. This is useful when specifying markup that is more
     * semantic for your use-case
     *
     * @default 'div'
     */
    as?: keyof JSX.IntrinsicElements | React.ComponentType

    /**
     * Provide a unique id for the table subtitle. This should be used along with
     * `aria-describedby` on `DataTable`
     */
    id: string
  } & React.HTMLAttributes<HTMLElement>
>

function TableSubtitle({as: Component = 'div', children, className, id, ...rest}: TableSubtitleProps) {
  const BaseComponent = Component as React.ElementType
  return (
    <BaseComponent
      {...rest}
      className={clsx('TableSubtitle', classes.TableSubtitle, className)}
      id={id}
      data-component="Table.Subtitle"
    >
      {children}
    </BaseComponent>
  )
}

function TableDivider() {
  return (
    <div className={clsx('TableDivider', classes.TableDivider)} role="presentation" data-component="Table.Divider" />
  )
}

export type TableActionsProps = React.PropsWithChildren

function TableActions({children}: TableActionsProps) {
  return (
    <div className={clsx('TableActions', classes.TableActions)} data-component="Table.Actions">
      {children}
    </div>
  )
}

// ----------------------------------------------------------------------------
// TableSkeleton
// ----------------------------------------------------------------------------
export type TableSkeletonProps<Data extends UniqueRow> = React.ComponentPropsWithoutRef<'table'> & {
  /**
   * Specify the amount of space that should be available around the contents of
   * a cell
   *
   * @default 'normal'
   */
  cellPadding?: 'condensed' | 'normal' | 'spacious'

  /**
   * Provide an array of columns for the table. Columns will render as the headers
   * of the table.
   */
  columns: Array<Column<Data>>

  /**
   * Optionally specify the number of rows which should be included in the
   * skeleton state of the component
   *
   * @default 10
   */
  rows?: number
}

function TableSkeleton<Data extends UniqueRow>({cellPadding, columns, rows = 10, ...rest}: TableSkeletonProps<Data>) {
  const {gridTemplateColumns} = useTableLayout(columns)
  return (
    <Table {...rest} cellPadding={cellPadding} gridTemplateColumns={gridTemplateColumns}>
      <TableHead>
        <TableRow>
          {Array.isArray(columns)
            ? columns.map((column, i) => {
                return (
                  <TableHeader key={i}>
                    {typeof column.header === 'string' ? column.header : column.header()}
                  </TableHeader>
                )
              })
            : null}
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          {Array.from({length: columns.length}).map((_, i) => {
            return (
              <TableCell key={i} className={clsx('TableCellSkeleton', classes.TableCellSkeleton)}>
                <VisuallyHidden>Loading</VisuallyHidden>
                <div className={clsx('TableCellSkeletonItems', classes.TableCellSkeletonItems)}>
                  {Array.from({length: rows}).map((_, i) => {
                    return (
                      <div key={i} className={clsx('TableCellSkeletonItem', classes.TableCellSkeletonItem)}>
                        <SkeletonText />
                      </div>
                    )
                  })}
                </div>
              </TableCell>
            )
          })}
        </TableRow>
      </TableBody>
    </Table>
  )
}

export {
  TableContainer,
  TableTitle,
  TableSubtitle,
  TableActions,
  TableDivider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableSortHeader,
  TableSelectionHeader,
  TableCell,
  TableRowSelection,
  TableCellPlaceholder,
  TableSkeleton,
}
