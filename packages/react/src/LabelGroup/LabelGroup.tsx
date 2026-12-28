import React from 'react'
import {XIcon} from '@primer/octicons-react'
import {getFocusableChild} from '@primer/behaviors/utils'
import VisuallyHidden from '../_VisuallyHidden'
import {AnchoredOverlay} from '../AnchoredOverlay'
import {Button, IconButton} from '../Button'
import {clsx} from 'clsx'
import classes from './LabelGroup.module.css'

export type LabelGroupProps = {
  /**
   * Customize the element type of the rendered container
   *
   * @default 'ul'
   */
  as?: React.ElementType
  /**
   * How hidden tokens should be shown. `'inline'` shows the hidden tokens after the visible tokens. `'overlay'` shows all tokens in an overlay that appears on top of the visible tokens.
   *
   * @default 'overlay'
   */
  overflowStyle?: 'inline' | 'overlay'
  /** How many tokens to show. `'auto'` truncates the tokens to fit in the parent container. Passing a number will truncate after that number tokens. If this is undefined, tokens will never be truncated. */
  visibleChildCount?: 'auto' | number
  /** Class name(s) for custom styling */
  className?: string
}
// Calculates the width of the overlay to cover the labels/tokens and the expand button.
const getOverlayWidth = (
  buttonClientRect: DOMRect,
  containerRef: React.RefObject<HTMLElement>,
  overlayPaddingPx: number,
) => overlayPaddingPx + buttonClientRect.right - (containerRef.current?.getBoundingClientRect().left || 0)

const InlineToggle: React.FC<{
  collapseButtonRef: React.RefObject<HTMLButtonElement>
  collapseInlineExpandedChildren: () => void
  expandButtonRef: React.RefCallback<HTMLButtonElement>
  hiddenItemIds: string[]
  isOverflowShown: boolean
  showAllTokensInline: () => void
  totalLength: number
}> = ({
  collapseButtonRef,
  collapseInlineExpandedChildren,
  expandButtonRef,
  hiddenItemIds,
  isOverflowShown,
  showAllTokensInline,
}) =>
  isOverflowShown ? (
    <Button ref={collapseButtonRef} onClick={collapseInlineExpandedChildren} size="small" variant="invisible">
      Show less
    </Button>
  ) : hiddenItemIds.length ? (
    <Button ref={expandButtonRef} variant="invisible" size="small" onClick={showAllTokensInline}>
      <VisuallyHidden>Show +{hiddenItemIds.length} more</VisuallyHidden>
      <span aria-hidden="true">+{hiddenItemIds.length}</span>
    </Button>
  ) : null

const OverlayToggle: React.FC<
  React.PropsWithChildren<{
    closeOverflowOverlay: () => void
    expandButtonRef: React.RefCallback<HTMLButtonElement>
    hiddenItemIds: string[]
    isOverflowShown: boolean
    openOverflowOverlay: () => void
    overlayPaddingPx: number
    overlayWidth?: number
    totalLength: number
  }>
> = ({
  children,
  closeOverflowOverlay,
  expandButtonRef,
  hiddenItemIds,
  isOverflowShown,
  openOverflowOverlay,
  overlayPaddingPx,
  overlayWidth,
  totalLength,
}) =>
  hiddenItemIds.length || isOverflowShown ? (
    <AnchoredOverlay
      open={isOverflowShown}
      onOpen={openOverflowOverlay}
      onClose={closeOverflowOverlay}
      width="auto"
      height="auto"
      align="start"
      side="inside-right"
      // expandButtonRef satisfies React.RefObject<HTMLButtonElement> because we manually set `.current` in the `useCallback` above
      anchorRef={expandButtonRef as unknown as React.RefObject<HTMLButtonElement>}
      anchorOffset={overlayPaddingPx * -1}
      alignmentOffset={overlayPaddingPx * -1}
      renderAnchor={props => (
        <Button variant="invisible" size="small" {...props} ref={expandButtonRef}>
          <VisuallyHidden>Show +{hiddenItemIds.length} more</VisuallyHidden>
          <span aria-hidden="true">+{hiddenItemIds.length}</span>
        </Button>
      )}
      focusZoneSettings={{disabled: true}}
      overlayProps={{role: 'dialog', 'aria-label': `All ${totalLength} labels`, 'aria-modal': true}}
    >
      <div className={classes.OverlayContainer} style={{width: overlayWidth, padding: `${overlayPaddingPx}px`}}>
        <div className={classes.OverlayInner}>{children}</div>
        <IconButton
          onClick={closeOverflowOverlay}
          icon={XIcon}
          aria-label="Close"
          variant="invisible"
          className={classes.CloseButton}
        />
      </div>
    </AnchoredOverlay>
  ) : null

// TODO: reduce re-renders
const LabelGroup: React.FC<React.PropsWithChildren<LabelGroupProps>> = ({
  children,
  visibleChildCount,
  overflowStyle = 'overlay',
  as: Component = 'ul',
  className,
}) => {
  const containerRef = React.useRef<HTMLElement>(null)
  const collapseButtonRef = React.useRef<HTMLButtonElement>(null)
  const firstHiddenIndexRef = React.useRef<number | undefined>(undefined)
  const [visibilityMap, setVisibilityMap] = React.useState<Record<string, boolean>>({})
  const [isOverflowShown, setIsOverflowShown] = React.useState<boolean>(false)
  const [buttonClientRect, setButtonClientRect] = React.useState<DOMRect>({
    width: 0,
    right: 0,
    height: 0,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    bottom: 0,
    toJSON: () => undefined,
  })

  const overlayPaddingPx = 8 // var(--base-size-8), hardcoded to do some math
  const hiddenItemIds = Object.keys(visibilityMap).filter(key => !visibilityMap[key])
  const childStructure = JSON.stringify([
    // eslint-disable-next-line @eslint-react/no-children-count
    React.Children.count(children),
    // eslint-disable-next-line @eslint-react/no-children-to-array
    React.Children.toArray(children).map(child => (typeof child === 'object' && 'key' in child ? child.key : null)),
  ])

  // `overlayWidth` is only needed when we render an overlay
  // if we don't use an overlay, we can skip the width calculation
  // and save on reflows caused by measuring DOM nodes.
  const overlayWidth =
    hiddenItemIds.length && overflowStyle === 'overlay'
      ? // eslint-disable-next-line react-hooks/refs
        getOverlayWidth(buttonClientRect, containerRef, overlayPaddingPx)
      : undefined

  const expandButtonRef: React.RefCallback<HTMLButtonElement> = React.useCallback(
    // eslint-disable-next-line react-hooks/immutability
    node => {
      if (node !== null) {
        const nodeClientRect = node.getBoundingClientRect()

        if (nodeClientRect.width !== buttonClientRect.width || nodeClientRect.right !== buttonClientRect.right) {
          setButtonClientRect(nodeClientRect)
        }

        // @ts-ignore you can set `.current` on ref objects or ref callbacks in React
        // eslint-disable-next-line react-hooks/immutability
        expandButtonRef.current = node
      }
    },
    [buttonClientRect],
  )

  // Sets the visibility map to hide children after the given index.
  const hideChildrenAfterIndex = React.useCallback((truncateAfter: number) => {
    const containerChildren = containerRef.current?.children || []
    const updatedEntries: Record<string, boolean> = {}
    for (const child of containerChildren) {
      const targetId = child.getAttribute('data-index')
      if (targetId) {
        updatedEntries[targetId] = parseInt(targetId, 10) < truncateAfter
      }
    }

    setVisibilityMap(updatedEntries)
  }, [])

  const openOverflowOverlay = React.useCallback(() => setIsOverflowShown(true), [setIsOverflowShown])

  const closeOverflowOverlay = React.useCallback(() => {
    setIsOverflowShown(false)
  }, [setIsOverflowShown])

  const collapseInlineExpandedChildren = React.useCallback(() => {
    setIsOverflowShown(false)

    if (visibleChildCount && typeof visibleChildCount === 'number') {
      hideChildrenAfterIndex(visibleChildCount)
    }

    // We need to manually re-focus the collapse button if we're not showing the full
    // list in an overlay.
    // TODO: get rid of this hack
    setTimeout(() => {
      // @ts-ignore you can set `.current` on ref objects or ref callbacks in React
      expandButtonRef.current?.focus()
    }, 10)
  }, [expandButtonRef, hideChildrenAfterIndex, visibleChildCount])

  const showAllTokensInline = React.useCallback(() => {
    setVisibilityMap({})
    setIsOverflowShown(true)
  }, [setVisibilityMap, setIsOverflowShown])

  React.useEffect(() => {
    // If we're not truncating, we don't need to run this useEffect.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!visibleChildCount || (isOverflowShown && overflowStyle === 'inline')) {
      return
    }

    if (visibleChildCount === 'auto') {
      let active = true
      const items = Array.from(containerRef.current?.children || []).filter(item => item.hasAttribute('data-index'))
      const currentIds = new Set(items.map(item => item.getAttribute('data-index')))
      const observations = new Map<Element, boolean>()
      // Discard observations for DOM children that no longer exist.
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-chain-state-updates, react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
      setVisibilityMap(previous => {
        const entries = Object.entries(previous).filter(([id]) => currentIds.has(id))
        return entries.length === Object.keys(previous).length ? previous : Object.fromEntries(entries)
      })

      // Instantiates the IntersectionObserver to track when children fit in the container.
      const observer = new IntersectionObserver(
        (entries: IntersectionObserverEntry[]) => {
          if (!active) return
          const updatedEntries: Record<string, boolean> = {}

          for (const entry of entries) {
            // Checks which children are intersecting the root container
            const targetId = entry.target.getAttribute('data-index')
            if (targetId) {
              updatedEntries[targetId] = entry.isIntersecting
              observations.set(entry.target, entry.isIntersecting)
            }
          }

          if (isOverflowShown && items.every(item => observations.get(item) === true)) {
            setIsOverflowShown(false)
          }

          // Updates the visibility map based on the intersection results.
          setVisibilityMap(prev =>
            Object.entries(updatedEntries).some(([id, visible]) => prev[id] !== visible)
              ? {...prev, ...updatedEntries}
              : prev,
          )
        },
        {
          root: containerRef.current,
          rootMargin: `0px -${buttonClientRect.width}px 0px 0px`,
          threshold: 1,
        },
      )

      for (const item of items) {
        observer.observe(item)
      }

      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (isOverflowShown && items.length === 0) {
        // eslint-disable-next-line react-you-might-not-need-an-effect/no-chain-state-updates, react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
        setIsOverflowShown(false)
      }

      return () => {
        active = false
        observer.disconnect()
      }
    }
    // We're not auto truncating, so we need to hide children after the given `visibleChildCount`.
    else {
      hideChildrenAfterIndex(visibleChildCount)
    }
  }, [buttonClientRect, childStructure, visibleChildCount, hideChildrenAfterIndex, isOverflowShown, overflowStyle])

  React.useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (overflowStyle === 'overlay' && visibleChildCount !== 'auto' && isOverflowShown && hiddenItemIds.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect, react-you-might-not-need-an-effect/no-chain-state-updates, react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
      setIsOverflowShown(false)
    }
  }, [overflowStyle, visibleChildCount, isOverflowShown, hiddenItemIds.length])

  // Updates the index of the first hidden child.
  // We need to keep track of this so we can focus the first hidden child when the overflow is shown inline.
  React.useEffect(() => {
    // If we're using an overlay, we don't need to keep track of the first hidden index.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (overflowStyle === 'overlay') {
      return
    }
    if (hiddenItemIds.length) {
      firstHiddenIndexRef.current = parseInt(hiddenItemIds[0], 10)
    }
  }, [hiddenItemIds, overflowStyle, isOverflowShown])

  // Updates the index of the first hidden child.
  // We need to keep track of this so we can focus the first hidden child when the overflow is shown inline.
  React.useEffect(() => {
    // If we're using an overlay, we don't need to focus the first child that was previously hidden.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (overflowStyle === 'overlay') {
      return
    }
    const firstHiddenChildDOM = document.querySelector<HTMLElement>(`[data-index="${firstHiddenIndexRef.current}"]`)
    const focusableChild = firstHiddenChildDOM ? getFocusableChild(firstHiddenChildDOM) : null

    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (isOverflowShown) {
      // If the first hidden child is focusable, focus it.
      // Otherwise, focus the collapse button.
      if (focusableChild) {
        focusableChild.focus()
      } else {
        collapseButtonRef.current?.focus()
      }
    }
  }, [overflowStyle, isOverflowShown])

  const isList = Component === 'ul' || Component === 'ol'
  const ToggleWrapper = isList ? 'li' : 'span'

  const ItemWrapperComponent = isList ? 'li' : 'span'

  // If truncation is enabled, we need to render based on truncation logic.
  return visibleChildCount ? (
    <Component
      ref={containerRef}
      data-overflow={overflowStyle === 'inline' && isOverflowShown ? 'inline' : undefined}
      data-list={isList || undefined}
      className={clsx(className, classes.Container)}
      data-component="LabelGroup"
    >
      {React.Children.map(children, (child, index) => (
        <ItemWrapperComponent
          // data-index is used as an identifier we can use in the IntersectionObserver
          data-index={index}
          className={clsx(classes.ItemWrapper, {
            [classes['ItemWrapper--hidden']]: hiddenItemIds.includes(index.toString()),
          })}
          key={index}
        >
          {child}
        </ItemWrapperComponent>
      ))}
      <ToggleWrapper data-component="LabelGroup.Toggle">
        {overflowStyle === 'inline' ? (
          <InlineToggle
            collapseButtonRef={collapseButtonRef}
            collapseInlineExpandedChildren={collapseInlineExpandedChildren}
            expandButtonRef={expandButtonRef}
            hiddenItemIds={hiddenItemIds}
            isOverflowShown={isOverflowShown}
            showAllTokensInline={showAllTokensInline}
            totalLength={React.Children.toArray(children).length}
          />
        ) : (
          <OverlayToggle
            closeOverflowOverlay={closeOverflowOverlay}
            expandButtonRef={expandButtonRef}
            hiddenItemIds={hiddenItemIds}
            isOverflowShown={isOverflowShown}
            openOverflowOverlay={openOverflowOverlay}
            overlayPaddingPx={overlayPaddingPx}
            overlayWidth={overlayWidth}
            totalLength={React.Children.toArray(children).length}
          >
            {children}
          </OverlayToggle>
        )}
      </ToggleWrapper>
    </Component>
  ) : (
    <Component
      data-overflow="inline"
      data-list={isList || undefined}
      className={clsx(className, classes.Container)}
      data-component="LabelGroup"
    >
      {isList
        ? React.Children.map(children, (child, index) => {
            return <li key={index}>{child}</li>
          })
        : children}
    </Component>
  )
}

LabelGroup.displayName = 'LabelGroup'

export default LabelGroup
