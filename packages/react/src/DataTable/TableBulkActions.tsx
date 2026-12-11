import React, {useCallback, useRef} from 'react'
import {clsx} from 'clsx'
import {AriaStatus} from '../live-region'
import {TableSelectionAnnouncementContext, defaultSelectedCountLabel} from './TableSelectionAnnouncementContext'
import VisuallyHidden from '../_VisuallyHidden'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import classes from './TableBulkActions.module.css'

export type TableBulkActionsProps = Omit<React.ComponentPropsWithoutRef<'div'>, 'role'> & {
  /**
   * The effectively selected row count. Keep the component mounted at zero so
   * count announcements and focus recovery can complete.
   */
  selectedCount: number

  /**
   * Choose the recovery destination when a focused action disappears and focus
   * has not moved elsewhere.
   */
  onFocusReturn?: () => void

  /**
   * Localize the visible and announced selected count, including zero.
   * Defaults to "N selected".
   */
  getSelectedCountLabel?: (selectedCount: number) => string
}

const TableBulkActions = React.forwardRef<HTMLDivElement, TableBulkActionsProps>(function TableBulkActions(
  {
    selectedCount,
    onFocusReturn,
    getSelectedCountLabel = defaultSelectedCountLabel,
    'aria-label': ariaLabel = 'Bulk actions',
    className,
    children,
    onFocusCapture,
    onBlurCapture,
    ...rest
  },
  ref,
) {
  const focusedAction = useRef<HTMLElement | null>(null)
  const focusObserver = useRef<MutationObserver | null>(null)
  const onFocusReturnRef = useRef(onFocusReturn)
  const active = selectedCount > 0
  const selectionAnnounced = React.useContext(TableSelectionAnnouncementContext)

  const disconnectFocusObserver = useCallback(() => {
    focusObserver.current?.disconnect()
    focusObserver.current = null
  }, [])

  const recoverFocus = useCallback(() => {
    const element = focusedAction.current
    if (element && !element.isConnected) {
      focusedAction.current = null
      disconnectFocusObserver()
      const document = element.ownerDocument
      if (document.activeElement === document.body) {
        onFocusReturnRef.current?.()
      }
    }
  }, [disconnectFocusObserver])

  const observeFocusedAction = useCallback(() => {
    disconnectFocusObserver()
    const element = focusedAction.current
    if (element) {
      const observer = new MutationObserver(recoverFocus)
      observer.observe(element.ownerDocument.body, {childList: true, subtree: true})
      focusObserver.current = observer
    }
  }, [disconnectFocusObserver, recoverFocus])

  useLayoutEffect(() => {
    onFocusReturnRef.current = onFocusReturn
    recoverFocus()
  })

  useLayoutEffect(() => {
    if (focusedAction.current && !focusObserver.current) {
      observeFocusedAction()
    }
    return disconnectFocusObserver
  }, [disconnectFocusObserver, observeFocusedAction])

  const count = (
    <AriaStatus as="span" className={classes.Count} hidden={selectionAnnounced} delayMs={150}>
      {getSelectedCountLabel(selectedCount)}
    </AriaStatus>
  )

  return (
    <div
      {...rest}
      onFocusCapture={event => {
        focusedAction.current = event.target
        observeFocusedAction()
        if (event.currentTarget.contains(event.target)) {
          event.target.scrollIntoView({block: 'nearest', inline: 'nearest'})
        }
        if (!event.defaultPrevented) {
          onFocusCapture?.(event)
        }
      }}
      onBlurCapture={event => {
        if (event.target.isConnected) {
          focusedAction.current = null
          disconnectFocusObserver()
        }
        if (!event.defaultPrevented) {
          onBlurCapture?.(event)
        }
      }}
      ref={ref}
      role={active ? 'group' : undefined}
      aria-label={active ? ariaLabel : undefined}
      data-component="Table.BulkActions"
      data-active={active || undefined}
      className={clsx(classes.TableBulkActions, className)}
    >
      <VisuallyHidden isVisible={active}>{count}</VisuallyHidden>
      {active ? <div className={classes.Actions}>{children}</div> : null}
    </div>
  )
})

export {TableBulkActions}
