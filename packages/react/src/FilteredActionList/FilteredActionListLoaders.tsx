import Spinner from '../Spinner'
import {Stack} from '../Stack/Stack'
import {SkeletonBox} from '../Skeleton/SkeletonBox'
import classes from './FilteredActionListLoaders.module.css'
import {FilteredActionListLoadingType, FilteredActionListLoadingTypes} from './constants'

import type {CSSProperties, JSX} from 'react'

export {FilteredActionListLoadingType, FilteredActionListLoadingTypes}

const SKELETON_ROW_HEIGHT = 24
const SKELETON_MIN_ROWS = 3
const SKELETON_PADDING = 8

export function FilteredActionListBodyLoader({
  loadingType,
  height,
  replacedListHeight,
}: {
  /** Which loader to render. Renders nothing for loading types that don't appear in the list body. */
  loadingType: FilteredActionListLoadingType
  /** Height of the list body in pixels, used to size the skeleton loader. */
  height: number
  /**
   * Height of the list the loader replaces in pixels, or 0 if there was none. Keeps the skeleton at that height instead
   * of the height of its rows.
   * @internal
   */
  replacedListHeight?: number
}): JSX.Element {
  switch (loadingType) {
    case FilteredActionListLoadingTypes.bodySpinner:
      return <LoadingSpinner data-testid="filtered-action-list-spinner" />
    case FilteredActionListLoadingTypes.bodySkeleton: {
      const rows = height < SKELETON_ROW_HEIGHT ? SKELETON_MIN_ROWS : height / SKELETON_ROW_HEIGHT
      const replacedRows = Math.floor((replacedListHeight ?? 0) / SKELETON_ROW_HEIGHT)
      return (
        <LoadingSkeleton
          data-testid="filtered-action-list-skeleton"
          rows={rows}
          fixedHeight={replacedListHeight !== undefined}
          style={
            replacedRows > 0
              ? ({'--skeleton-height': `${replacedRows * SKELETON_ROW_HEIGHT + SKELETON_PADDING}px`} as CSSProperties)
              : undefined
          }
        />
      )
    }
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

function LoadingSkeleton({
  rows = 10,
  fixedHeight,
  ...props
}: {
  rows: number
  fixedHeight: boolean
  style?: CSSProperties
}): JSX.Element {
  return (
    <div
      className={classes.LoadingSkeletonContainer}
      data-component="FilteredActionList.Skeleton"
      data-fixed-height={fixedHeight || undefined}
    >
      <Stack direction="vertical" gap="condensed" className={classes.LoadingSkeletonRows} {...props}>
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
