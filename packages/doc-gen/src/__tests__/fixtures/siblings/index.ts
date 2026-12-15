import {Table, TableHead} from './Table'

function DataTable({rows}: {rows: number}) {
  return rows
}

const TableWithSubComponents = Object.assign(Table, {Head: TableHead})

export {DataTable, TableWithSubComponents as Table}
export type {TableOptions} from './Table'
