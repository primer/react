import React from 'react'

export function Table({
  dense,
}: {
  /**
   * Reduce the cell padding
   *
   * @default false
   */
  dense?: boolean
}) {
  return <table data-dense={dense} />
}

export function TableHead({sticky}: {sticky: boolean}) {
  return <thead data-sticky={sticky} />
}

export type TableOptions = {
  onSort?: () => void
}
