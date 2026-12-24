import {useRef, useState} from 'react'
import Spinner from '../Spinner'
import {Stack} from '../Stack/Stack'
import {SkeletonBox} from '../Skeleton/SkeletonBox'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import classes from './FilteredActionListLoaders.module.css'
import {FilteredActionListLoadingType, FilteredActionListLoadingTypes} from './constants'

import type {CSSProperties, JSX} from 'react'

export {FilteredActionListLoadingType, FilteredActionListLoadingTypes}

const SKELETON_ROW_HEIGHT = 24
// Enough rows to fill most panels without measuring. CSS hides the rows that don't fit.
const SKELETON_MIN_ROWS = 40

export function FilteredActionListBodyLoader({
  loadingType,
  height,
}: {
  /** Which loader to render. Renders nothing for loading types that don't appear in the list body. */
  loadingType: FilteredActionListLoadingType
  /** Height of the list body in pixels, which the skeleton loader starts from. It grows to fill its container. */
  height: number
}): JSX.Element {
  switch (loadingType) {
    case FilteredActionListLoadingTypes.bodySpinner:
      return <LoadingSpinner data-testid="filtered-action-list-spinner" />
    case FilteredActionListLoadingTypes.bodySkeleton:
      return <LoadingSkeleton data-testid="filtered-action-list-skeleton" height={height} />
    default:
      return <></>
  }
}

function LoadingSpinner({...props}): JSX.Element {
  return (
    <div className={classes.LoadingSpinner} data-component="FilteredActionList.Spinner">
      <Spinner {...props} />
    </div>
  )
}

function LoadingSkeleton({height, ...props}: {height: number}): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const [rows, setRows] = useState(() => Math.max(SKELETON_MIN_ROWS, Math.floor(height / SKELETON_ROW_HEIGHT)))

  // A taller body needs more rows. This runs before paint, and only a body that isn't full renders again.
  useIsomorphicLayoutEffect(() => {
    const rowsToFill = Math.floor(containerRef.current!.clientHeight / SKELETON_ROW_HEIGHT)
    if (rowsToFill > rows) setRows(rowsToFill)
  })

  return (
    <div
      ref={containerRef}
      className={classes.LoadingSkeletonContainer}
      style={height < SKELETON_ROW_HEIGHT ? undefined : ({'--skeleton-height': `${height}px`} as CSSProperties)}
      data-component="FilteredActionList.Skeleton"
    >
      <Stack direction="vertical" gap="condensed" wrap="wrap" className={classes.LoadingSkeletonRows} {...props}>
        {Array.from({length: rows}, (_, i) => (
          <Stack key={i} direction="horizontal" gap="condensed" align="center" className={classes.LoadingSkeletonRow}>
            <SkeletonBox width="16px" height="16px" />
            <SkeletonBox height="10px" className={classes.LoadingSkeleton} />
          </Stack>
        ))}
      </Stack>
    </div>
  )
}
