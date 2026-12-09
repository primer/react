import {clsx} from 'clsx'
import type {To} from 'history'
import React, {useRef, useState} from 'react'
import {FocusKeys, useFocusZone} from '../hooks/useFocusZone'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

import styles from './TabNav.module.css'

/**
 * @deprecated
 */
export type TabNavProps = React.HTMLProps<HTMLDivElement>

/**
 * @deprecated
 */
function TabNav({children, 'aria-label': ariaLabel, ...rest}: TabNavProps) {
  const customContainerRef = useRef<HTMLElement>(null)

  // Detect if the TabNav is inside an ActionMenu.
  const [isInsideMenu, setIsInsideMenu] = useState(false)
  React.useEffect(() => {
    if (customContainerRef.current) {
      const menu = customContainerRef.current.closest<HTMLElement>('[role=menu]')
      if (menu) {
        setIsInsideMenu(true)
      }
    }
  }, [customContainerRef])

  const customStrategy = React.useCallback(() => {
    const selectedTab = customContainerRef.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')
    const firstTab = customContainerRef.current?.querySelector<HTMLElement>('[role=tab]')
    return selectedTab ?? firstTab ?? undefined
  }, [customContainerRef])

  const {containerRef: navRef} = useFocusZone(
    {
      containerRef: customContainerRef,
      bindKeys: FocusKeys.ArrowHorizontal | FocusKeys.HomeAndEnd,
      focusOutBehavior: 'wrap',
      // Use 'previous' strategy when inside an ActionMenu to avoid
      // conflicting with the ActionMenu's focus zone.
      //
      // WARNING: We don't recommend using TabNav inside an ActionMenu.
      // This is a workaround to avoid breaking existing code.
      focusInStrategy: isInsideMenu ? 'previous' : customStrategy,
      focusableElementFilter: element => element.getAttribute('role') === 'tab',
    },
    [isInsideMenu],
  )

  return (
    <div {...rest} ref={navRef as React.RefObject<HTMLDivElement>} data-component="TabNav">
      <nav aria-label={ariaLabel} className={styles.TabNavNav}>
        <div role="tablist" className={styles.TabNavTabList}>
          {children}
        </div>
      </nav>
    </div>
  )
}

/**
 * @deprecated
 */
export type TabNavLinkProps = React.DetailedHTMLProps<React.HTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement> & {
  /**
   * Used when the item is rendered using a component like React Router's `Link`. The path to navigate to.
   */
  to?: To
  /**
   * Whether the tab is selected. Sets `aria-selected` and the selected styles.
   */
  selected?: boolean
  /**
   * The URL the link points to.
   */
  href?: string
  /**
   * Class name applied to the link.
   */
  className?: string
  /**
   * The element or component to render.
   *
   * @default 'a'
   */
  as?: React.ElementType | 'a' | 'button' | 'div'
  /**
   * Passed through to the rendered element, so it only takes effect on elements that support `disabled`, such as `button`.
   */
  disabled?: boolean
}

/**
 * @deprecated
 */
const TabNavLink = React.forwardRef(function TabNavLink(
  {selected, className, as: Component = 'a', ...rest}: TabNavLinkProps,
  ref,
) {
  return (
    <Component
      ref={ref}
      role="tab"
      tabIndex={-1}
      aria-selected={selected ? true : undefined}
      className={clsx('TabNav-item', styles.TabNavLink, selected && 'selected', selected && styles.Selected, className)}
      {...rest}
      data-component="TabNav.Link"
    />
  )
}) as PolymorphicForwardRefComponent<'a', TabNavLinkProps>

TabNavLink.displayName = 'TabNav.Link'

export default Object.assign(TabNav, {Link: TabNavLink})
