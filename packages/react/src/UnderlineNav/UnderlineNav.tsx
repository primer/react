import type {RefObject} from 'react'
import type React from 'react'
import {forwardRef, useMemo, useRef, useState} from 'react'
import VisuallyHidden from '../_VisuallyHidden'
import {ActionList} from '../ActionList'
import {ActionMenu} from '../ActionMenu'
import CounterLabel from '../CounterLabel'
import {LoadingCounter, UnderlineItemList, UnderlineWrapper} from '../internal/components/UnderlineTabbedInterface'
import {OverflowObserverProvider} from '../internal/components/OverflowObserverProvider'
import {invariant} from '../utils/invariant'
import classes from './UnderlineNav.module.css'
import {UnderlineNavContext} from './UnderlineNavContext'
import {UnderlineNavItemsRegistry, type UnderlineNavItemProps} from './UnderlineNavItemsRegistry'
import {SkeletonText} from '../SkeletonText'
import {clsx} from 'clsx'
import {useDevOnlyEffect} from '../internal/hooks/useDevOnlyEffect'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {getValidChildren, isCurrent} from './utils'

export type UnderlineNavProps = {
  /**
   * The `UnderlineNav.Item` elements to render.
   */
  children: React.ReactNode
  /**
   * A unique name for the rendered nav landmark. It is also used for a visually hidden heading, "_aria-label_ navigation", rendered before the landmark.
   */
  'aria-label'?: React.AriaAttributes['aria-label']
  /**
   * The HTML element or React component used to render the outermost element.
   *
   * @default 'nav'
   */
  as?: React.ElementType
  /**
   * Class name applied to the outermost element.
   */
  className?: string
  /**
   * Loading state for all counters. It displays loading animation for individual counters (UnderlineNav.Item) until all are resolved. It is needed to prevent multiple layout shift.
   *
   * @default false
   */
  loadingCounters?: boolean
  /**
   * `inset` children are offset horizontally from container edges. `flush` children are flush horizontally with container edges, which aligns the tabs with the content above and below them.
   *
   * @default 'inset'
   */
  variant?: 'inset' | 'flush'
  /**
   * Controls the container width below which icons are hidden to save space.
   * To keep icons visible in a narrow container, use a smaller breakpoint such as `xsmall`, or set to `null` to
   * always show icons.
   *
   * @default 'medium'
   */
  hideIconsBreakpoint?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge' | null
}

export const UnderlineNav = forwardRef(
  (
    {
      as = 'nav',
      'aria-label': ariaLabel,
      loadingCounters = false,
      variant = 'inset',
      className,
      children,
      hideIconsBreakpoint = 'medium',
    }: UnderlineNavProps,
    forwardedRef,
  ) => {
    const backupRef = useRef<HTMLElement>(null)
    const navRef = (forwardedRef ?? backupRef) as RefObject<HTMLElement>
    const listRef = useRef<HTMLUListElement>(null)

    const [registeredItems, setRegisteredItems] = UnderlineNavItemsRegistry.useRegistryState()

    const overflowMenuItems = Array.from(registeredItems?.entries() ?? []).filter(
      (entry): entry is [string, UnderlineNavItemProps] => entry[1] !== null,
    )

    const isOverflowing = overflowMenuItems.length > 0

    // Find the current item if it has overflowed into the menu, so we can reflect
    // its "current" state on the overflow menu anchor.
    const overflowingCurrentItem = overflowMenuItems.some(([, itemProps]) => isCurrent(itemProps))

    const validChildren = getValidChildren(children)

    useDevOnlyEffect(() => {
      // Address illegal state where there are multiple items that have `aria-current='page'` attribute
      const activeElements = validChildren.filter(child => isCurrent(child.props))
      invariant(activeElements.length <= 1, 'Only one current element is allowed')
      invariant(ariaLabel, 'Use the `aria-label` prop to provide an accessible label for assistive technology')
    }, [validChildren, ariaLabel])

    const contextValue = useMemo(
      () => ({
        loadingCounters,
      }),
      [loadingCounters],
    )

    const [menuOpen, setMenuOpen] = useState(false)

    const moreRef = useRef<HTMLButtonElement>(null)
    const focusedRef = useRef<HTMLElement | null>(null)

    // The browser can drop focus before the overflow registry catches up.
    useIsomorphicLayoutEffect(() => {
      const focused = focusedRef.current
      const list = listRef.current
      if (!focused || !list || !registeredItems) return

      const id = focused.closest<HTMLElement>('[data-underline-item]')?.getAttribute('data-underline-item')
      if (focused === moreRef.current && !isOverflowing) {
        list.lastElementChild?.querySelector<HTMLElement>(':scope > *')?.focus()
      } else if (id && list.contains(focused) && registeredItems.get(id)) {
        moreRef.current?.focus()
      } else if (id && !list.contains(focused) && registeredItems.get(id) === null) {
        setMenuOpen(false)
        list.querySelector<HTMLElement>(`[data-underline-item="${id}"] > *`)?.focus()
      }
    }, [registeredItems, isOverflowing])

    // Edge case to avoid empty menu: close the menu if it's open but there's no longer an overflow (window resized or items removed)
    if (menuOpen && !isOverflowing) setMenuOpen(false)

    return (
      <UnderlineNavContext.Provider value={contextValue}>
        {ariaLabel && <VisuallyHidden as="h2">{`${ariaLabel} navigation`}</VisuallyHidden>}
        <UnderlineWrapper
          as={as}
          aria-label={ariaLabel}
          className={clsx(classes.UnderlineWrapper, className)}
          ref={navRef}
          onFocusCapture={(event: React.FocusEvent<HTMLElement>) => {
            focusedRef.current = event.target
          }}
          onBlurCapture={(event: React.FocusEvent<HTMLElement>) => {
            if (event.relatedTarget || event.target.checkVisibility({visibilityProperty: true})) {
              focusedRef.current = null
            }
          }}
          data-variant={variant}
          data-overflow-mode="wrap"
          data-hide-icons-breakpoint={hideIconsBreakpoint ?? undefined}
          // Ensure button is shown (after initial render) on browsers that don't support scroll-driven animations
          data-has-overflow={isOverflowing ? 'true' : undefined}
        >
          <UnderlineItemList ref={listRef} role="list" className={classes.ItemsList}>
            {/* Empty first element allows real first item to wrap out of view on tiny screens */}
            <li role="presentation" aria-hidden className={classes.WrapSpacer} />
            <OverflowObserverProvider rootRef={navRef}>
              <UnderlineNavItemsRegistry.Provider setRegistry={setRegisteredItems}>
                {children}
              </UnderlineNavItemsRegistry.Provider>
            </OverflowObserverProvider>
          </UnderlineItemList>

          <div className={classes.MoreButtonContainer}>
            <div className={classes.MoreButtonDivider} />

            <ActionMenu anchorRef={moreRef} open={menuOpen} onOpenChange={setMenuOpen}>
              <ActionMenu.Button
                className={classes.MoreButton}
                variant="invisible"
                data-component="overflow-menu-button"
                data-current={overflowingCurrentItem ? 'true' : undefined}
                aria-label={overflowingCurrentItem ? `More items, including current item` : undefined}
              >
                <span>
                  More<VisuallyHidden as="span"> items</VisuallyHidden>
                </span>
              </ActionMenu.Button>

              <ActionMenu.Overlay>
                <ActionList>
                  {registeredItems === undefined ? (
                    <ActionList.Item>
                      <SkeletonText />
                    </ActionList.Item>
                  ) : (
                    overflowMenuItems.map(([key, allProps]) => {
                      const {children: menuItemChildren, counter, onSelect, ...menuItemProps} = allProps

                      return (
                        <ActionList.LinkItem
                          key={key}
                          data-underline-item={key}
                          onClick={event => onSelect?.(event)}
                          {...(menuItemProps as Omit<typeof menuItemProps, 'as'>)}
                          className={classes.OverflowMenuItem}
                        >
                          <span className={classes.OverflowMenuItemLabel}>{menuItemChildren}</span>

                          {loadingCounters ? (
                            <ActionList.TrailingVisual>
                              <LoadingCounter />
                            </ActionList.TrailingVisual>
                          ) : (
                            counter !== undefined && (
                              <ActionList.TrailingVisual>
                                <span data-component="counter">
                                  <CounterLabel>{counter}</CounterLabel>
                                </span>
                              </ActionList.TrailingVisual>
                            )
                          )}
                        </ActionList.LinkItem>
                      )
                    })
                  )}
                </ActionList>
              </ActionMenu.Overlay>
            </ActionMenu>
          </div>
        </UnderlineWrapper>
      </UnderlineNavContext.Provider>
    )
  },
)

UnderlineNav.displayName = 'UnderlineNav'
