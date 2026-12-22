import {ChevronDownIcon, PlusIcon, type Icon} from '@primer/octicons-react'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import React, {isValidElement} from 'react'
import {clsx} from 'clsx'
import type {
  ActionListTrailingActionProps,
  ActionListDividerProps,
  ActionListLeadingVisualProps,
  ActionListTrailingVisualProps,
  ActionListGroupHeadingProps,
} from '../ActionList'
import {ActionList} from '../ActionList'
import {SubItem} from '../ActionList/Item'
import {ActionListContainerContext} from '../ActionList/ActionListContainerContext'
import {useId} from '../hooks/useId'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import classes from '../ActionList/ActionList.module.css'
import navListClasses from './NavList.module.css'
import {flushSync} from 'react-dom'
import {useSlots} from '../hooks/useSlots'
import {fixedForwardRef, type DistributiveOmit, type PolymorphicProps} from '../utils/modern-polymorphic'
import HeadingComponent from '../Heading'
import visuallyHiddenClasses from '../_VisuallyHidden.module.css'
import type {FCWithSlotMarker} from '../utils/types/Slots'
import {asSlot} from '../utils/as-slot'
import {useFunctionClassNameWarning} from '../internal/hooks/useFunctionClassNameWarning'
import type {StringClassNamePolymorphicComponent} from '../internal/types/StringClassNameComponent'

type HeadingLevels = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

// NavList establishes a shallow hierarchy: the NavList itself is named by a
// heading (h2 or h3) and its groups render one level deeper (h3 or h4). We don't
// expose an h1 (that's the page title) and we don't go deeper than h4.
type NavListHeadingLevels = 'h2' | 'h3'

// Publishes the resolved numeric level of a NavList.Heading (e.g. 2 for an h2) so
// NavList.Group/NavList.GroupHeading can default to one level deeper. `null` when
// there is no NavList.Heading, in which case groups keep their historical h3 default.
const NavListHeadingLevelContext = React.createContext<number | null>(null)

function headingTagToLevel(as: NavListHeadingLevels): number {
  return Number.parseInt(as.slice(1), 10)
}

function levelToHeadingTag(level: number): HeadingLevels {
  // Clamp to h4 so group headings never go deeper than the supported hierarchy.
  const clamped = Math.min(Math.max(level, 1), 4)
  return `h${clamped}` as HeadingLevels
}

// ----------------------------------------------------------------------------
// NavList

export type NavListProps = {
  /** The list content: `NavList.Item`, `NavList.Group`, and `NavList.Divider` elements, plus an optional `NavList.Heading`. */
  children: React.ReactNode
  /**
   * Disable the gap between items when the item gap feature is enabled.
   *
   * @default false
   */
  disableItemGap?: boolean
} & React.ComponentProps<'nav'>

const Root = React.forwardRef<HTMLElement, NavListProps>(
  ({children, disableItemGap, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, ...props}, ref) => {
    const [slots, childrenWithoutHeading] = useSlots(children, {
      heading: Heading,
    })

    const fallbackHeadingId = useId()
    const heading = slots.heading
    const headingId = heading ? (heading.props.id ?? fallbackHeadingId) : undefined
    const headingLevel = heading ? headingTagToLevel(heading.props.as ?? 'h2') : null

    // Don't override a consumer-supplied accessible name; otherwise label the
    // <nav> landmark with the heading so it gets an accessible name automatically.
    const navLabelledby = ariaLabelledby ?? (ariaLabel ? undefined : headingId)

    return (
      <nav {...props} aria-label={ariaLabel} aria-labelledby={navLabelledby} ref={ref} data-component="NavList">
        <NavListHeadingLevelContext.Provider value={headingLevel}>
          {heading ? React.cloneElement(heading, {id: headingId}) : null}
          <ActionListContainerContext.Provider
            value={{
              container: 'NavList',
            }}
          >
            <ActionList disableItemGap={disableItemGap}>{childrenWithoutHeading}</ActionList>
          </ActionListContainerContext.Provider>
        </NavListHeadingLevelContext.Provider>
      </nav>
    )
  },
)

Root.displayName = 'NavList'

// ----------------------------------------------------------------------------
// NavList.Heading

export type NavListHeadingProps = {
  /**
   * Semantic heading level for the NavList. Also sets the default level for child group headings, which render one level deeper (h3 under an h2, h4 under an h3). Constrained to h2/h3 so the hierarchy stays shallow.
   *
   * @default 'h2'
   */
  as?: NavListHeadingLevels
  /**
   * Visually hide the heading while keeping it available to assistive technology and as the accessible name for the `nav` landmark.
   *
   * @default false
   */
  visuallyHidden?: boolean
} & React.ComponentPropsWithoutRef<'h2'>

const Heading: FCWithSlotMarker<NavListHeadingProps> = ({
  as = 'h2',
  visuallyHidden = false,
  className,
  children,
  ...props
}) => {
  return (
    <HeadingComponent
      as={as}
      variant="small"
      className={clsx(
        // Apply the visually-hidden styles directly to the heading rather than wrapping
        // it in a span (a heading isn't valid phrasing content inside a span).
        visuallyHidden ? visuallyHiddenClasses.InternalVisuallyHidden : navListClasses.Heading,
        className,
      )}
      data-component="NavList.Heading"
      {...props}
    >
      {children}
    </HeadingComponent>
  )
}

Heading.displayName = 'NavList.Heading'
Heading.__SLOT__ = Symbol('NavList.Heading')

// ----------------------------------------------------------------------------
// NavList.Item

type NavListItemOwnProps = {
  /** The item's content, including its label, visuals, `NavList.TrailingAction`, and an optional `NavList.SubNav`. */
  children: React.ReactNode
  /** The open state of the item when it is initially rendered if the item has a SubNav. */
  defaultOpen?: boolean
  /**
   * The URL that the item navigates to. `href` is passed to the underlying `<a>` element. If `as` is specified, the component may need different props. If the item contains a sub-nav, the item is rendered as a `<button>` and `href` is ignored.
   */
  href?: string
  /**
   * Set `aria-current` to `"page"` to indicate that the item represents the current page. Set `aria-current` to `"location"` to indicate that the item represents the current location on a page. For more information about `aria-current`, see [MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-current).
   *
   * @default false
   */
  'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean
  /** Text to explain why this item is currently inactive and cannot be activated. */
  inactiveText?: string
  /** Text shown in a tooltip when the item is hovered or focused. */
  tooltipText?: string
}

export type NavListItemProps<As extends React.ElementType = React.ElementType> = PolymorphicProps<
  As,
  'a',
  NavListItemOwnProps
>

const ItemComponent: StringClassNamePolymorphicComponent<'a', NavListItemOwnProps> = fixedForwardRef(
  <As extends React.ElementType = 'a'>(
    {'aria-current': ariaCurrent, children, defaultOpen, tooltipText, as: Component, ...props}: NavListItemProps<As>,
    ref: React.ForwardedRef<unknown>,
  ) => {
    useFunctionClassNameWarning('NavList.Item', props.className)
    const {depth} = React.useContext(SubNavContext)

    // Extract SubNav from children; useSlots also returns `rest` with TrailingAction filtered out.
    const [slots, childrenWithoutSubNavOrTrailingAction] = useSlots(children, {
      subNav: SubNav,
      trailingAction: TrailingAction,
    })
    const subNav = slots.subNav

    if (!isValidElement(subNav) && defaultOpen)
      // eslint-disable-next-line no-console
      console.error('NavList.Item must have a NavList.SubNav to use defaultOpen.')

    // Render ItemWithSubNav if SubNav is present
    if (subNav && isValidElement(subNav)) {
      return (
        <ItemWithSubNav
          subNav={subNav}
          depth={depth}
          defaultOpen={defaultOpen}
          tooltipText={tooltipText}
          style={{'--subitem-depth': depth} as React.CSSProperties}
        >
          {childrenWithoutSubNavOrTrailingAction}
        </ItemWithSubNav>
      )
    }

    // Type safety for the polymorphic `as` prop is enforced at the
    // Item boundary via fixedForwardRef. Internally we widen
    // LinkItem's type so TypeScript doesn't re-check the generic
    // constraint across two polymorphic layers.
    const InternalLinkItem: React.ElementType = ActionList.LinkItem
    return (
      <InternalLinkItem
        ref={ref}
        as={Component}
        aria-current={ariaCurrent}
        active={Boolean(ariaCurrent) && ariaCurrent !== 'false'}
        style={{'--subitem-depth': depth} as React.CSSProperties}
        data-component="NavList.Item"
        _PrivateTooltipText={tooltipText}
        {...props}
      >
        {children}
      </InternalLinkItem>
    )
  },
)

const Item = Object.assign(ItemComponent, {displayName: 'NavList.Item'})

// ----------------------------------------------------------------------------
// ItemWithSubNav (internal)

type ItemWithSubNavProps = {
  children: React.ReactNode
  subNav: React.ReactNode
  depth: number
  defaultOpen?: boolean
  tooltipText?: string
  style: React.CSSProperties
}

const ItemWithSubNavContext = React.createContext<{buttonId: string; subNavId: string; isOpen: boolean}>({
  buttonId: '',
  subNavId: '',
  isOpen: false,
})

function hasCurrentNavItem(node: React.ReactNode): boolean {
  if (
    !isValidElement<{
      children?: React.ReactNode
      'aria-current'?: NavListItemProps['aria-current']
    }>(node)
  ) {
    return false
  }

  const ariaCurrent = node.props['aria-current']
  if (Boolean(ariaCurrent) && ariaCurrent !== 'false') {
    return true
  }

  if (!node.props.children) {
    return false
  }

  return React.Children.toArray(node.props.children).some(hasCurrentNavItem)
}

function ItemWithSubNav({children, subNav, depth: _depth, defaultOpen, tooltipText, style}: ItemWithSubNavProps) {
  const buttonId = useId()
  const subNavId = useId()

  // We have to use recursion to check if the current nav item is part of the subnav before initial render
  // which is why we can't use the querySelector on the ref as it will cause the parent item to blink during first render.
  const hasCurrentItem = React.useMemo(() => hasCurrentNavItem(subNav), [subNav])
  const [isOpen, setIsOpen] = React.useState((defaultOpen || null) ?? hasCurrentItem)
  const subNavRef = React.useRef<HTMLUListElement>(null)
  const [containsCurrentItem, setContainsCurrentItem] = React.useState(hasCurrentItem)

  useIsomorphicLayoutEffect(() => {
    // The React tree check handles the initial render before refs exist. The DOM fallback handles custom link
    // components that compute aria-current internally instead of receiving it as a prop.
    // valid values: page, step, location, date, time, true and false
    const currentItem =
      hasCurrentNavItem(subNav) || Boolean(subNavRef.current?.querySelector('[aria-current]:not([aria-current=false])'))
    setContainsCurrentItem(currentItem)

    if (currentItem) {
      setIsOpen(true)
    }
  }, [subNav, buttonId])

  return (
    <ItemWithSubNavContext.Provider value={{buttonId, subNavId, isOpen}}>
      <ActionList.Item
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={subNavId}
        active={!isOpen && containsCurrentItem}
        onSelect={() => setIsOpen(open => !open)}
        style={style}
        data-component="NavList.Item"
        _PrivateTooltipText={tooltipText}
      >
        {children}
        {/* What happens if the user provides a TrailingVisual? */}
        <ActionList.TrailingVisual>
          <ChevronDownIcon className={classes.ExpandIcon} />
        </ActionList.TrailingVisual>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <SubItem>{React.cloneElement(subNav as React.ReactElement<any>, {ref: subNavRef})}</SubItem>
      </ActionList.Item>
    </ItemWithSubNavContext.Provider>
  )
}

// ----------------------------------------------------------------------------
// NavList.SubNav

export type NavListSubNavProps = {
  /** The nested `NavList.Item` elements. */
  children: React.ReactNode
}

const SubNavContext = React.createContext<{depth: number}>({depth: 0})

// NOTE: SubNav must be a direct child of an Item
const SubNav = React.forwardRef<HTMLUListElement, NavListSubNavProps>(({children}, forwardedRef) => {
  const {buttonId, subNavId} = React.useContext(ItemWithSubNavContext)
  const {depth} = React.useContext(SubNavContext)
  if (!buttonId || !subNavId) {
    // eslint-disable-next-line no-console
    console.error('NavList.SubNav must be a child of a NavList.Item')
  }

  if (depth > 3) {
    // eslint-disable-next-line no-console
    console.error(
      'NavList.SubNav only supports four levels of nesting. Consider flattening your navigation hierarchy or rethinking your information architecture.',
    )
    return null
  }

  return (
    <SubNavContext.Provider value={{depth: depth + 1}}>
      <ul
        className={classes.SubGroup}
        id={subNavId}
        aria-labelledby={buttonId}
        ref={forwardedRef}
        data-component="NavList.SubNav"
      >
        {children}
      </ul>
    </SubNavContext.Provider>
  )
}) as PolymorphicForwardRefComponent<'ul', NavListSubNavProps>

SubNav.displayName = 'NavList.SubNav'

// ----------------------------------------------------------------------------
// NavList.LeadingVisual

export type NavListLeadingVisualProps = ActionListLeadingVisualProps

const LeadingVisual = ActionList.LeadingVisual

LeadingVisual.displayName = 'NavList.LeadingVisual'

// ----------------------------------------------------------------------------
// NavList.TrailingVisual

export type NavListTrailingVisualProps = ActionListTrailingVisualProps

const TrailingVisual = ActionList.TrailingVisual

TrailingVisual.displayName = 'NavList.TrailingVisual'

// ----------------------------------------------------------------------------
// NavList.Divider

export type NavListDividerProps = ActionListDividerProps

const Divider = ActionList.Divider

Divider.displayName = 'NavList.Divider'

// NavList.TrailingAction

export type NavListTrailingActionProps = ActionListTrailingActionProps

const TrailingAction = ActionList.TrailingAction

TrailingAction.displayName = 'NavList.TrailingAction'

// ----------------------------------------------------------------------------
// NavList.Group

export type NavListGroupProps = React.HTMLAttributes<HTMLLIElement> & {
  /** A related set of `NavList.Item` elements. */
  children: React.ReactNode
  /**
   * The text that gets rendered as the group's heading. Alternatively, you can pass the `NavList.GroupHeading` component as a child of `NavList.Group`.
   * If both `title` and `NavList.GroupHeading` are passed, `NavList.GroupHeading` will be rendered as the heading.
   */
  title?: string
  /**
   * Whether to hide the divider that is rendered before the group.
   *
   * @default false
   */
  hideDivider?: boolean
}

function flattenFragmentChildren(children: React.ReactNode): React.ReactNode[] {
  const flattenedChildren: React.ReactNode[] = []
  // eslint-disable-next-line github/array-foreach -- React.Children.toArray changes element identity, which is needed to remove the slotted child from its fragment.
  React.Children.forEach(children, child => {
    if (React.isValidElement(child) && child.type === React.Fragment) {
      flattenedChildren.push(...flattenFragmentChildren((child.props as {children?: React.ReactNode}).children))
    } else {
      flattenedChildren.push(child)
    }
  })
  return flattenedChildren
}

function removeChildFromFragments(children: React.ReactNode, childToRemove: React.ReactElement): React.ReactNode {
  return React.Children.map(children, child => {
    if (child === childToRemove) return null
    if (React.isValidElement(child) && child.type === React.Fragment) {
      return React.cloneElement(
        child,
        undefined,
        removeChildFromFragments((child.props as {children?: React.ReactNode}).children, childToRemove),
      )
    }
    return child
  })
}

const Group: React.FC<NavListGroupProps> = ({title, children, hideDivider, ...props}) => {
  const headingLevel = React.useContext(NavListHeadingLevelContext)
  const [slots] = useSlots(flattenFragmentChildren(children), {
    groupHeading: GroupHeading,
  })
  const childrenWithoutHeading = slots.groupHeading ? removeChildFromFragments(children, slots.groupHeading) : children
  // Default the group heading to one level below the NavList.Heading (h3 under an
  // h2, h4 under an h3), falling back to h3 when there is no NavList.Heading. To
  // use a different level, pass NavList.GroupHeading with an explicit `as` instead.
  const groupHeadingAs = headingLevel ? levelToHeadingTag(headingLevel + 1) : 'h3'
  return (
    <>
      {!hideDivider && <ActionList.Divider />}
      <ActionList.Group {...props}>
        {slots.groupHeading ? (
          React.cloneElement(slots.groupHeading, {headingWrapElement: 'div'})
        ) : title ? (
          <ActionList.GroupHeading as={groupHeadingAs} data-component="ActionList.GroupHeading">
            {title}
          </ActionList.GroupHeading>
        ) : null}
        {childrenWithoutHeading}
      </ActionList.Group>
    </>
  )
}
// ----------------------------------------------------------------------------
// NavList.GroupExpand

type GroupItemOwnProps = {
  text: string
  trailingVisual?: Icon | string
  leadingVisual?: Icon
  trailingAction?: ActionListTrailingActionProps
  'data-expand-focus-target'?: string
}

type GroupItemProps<As extends React.ElementType> = GroupItemOwnProps &
  Omit<NavListItemOwnProps, 'children'> &
  DistributiveOmit<React.ComponentPropsWithRef<As>, 'as' | 'children' | keyof GroupItemOwnProps>

type GroupItem<As extends React.ElementType = 'a'> =
  | (GroupItemProps<'a'> & {as?: 'a'})
  | (As extends 'a' ? never : GroupItemProps<As> & {as: As})

export type NavListGroupExpandProps<As extends React.ElementType = 'a'> = {
  /**
   * Text of the button that shows more items. It is also the button's accessible name.
   *
   * @default 'Show more'
   */
  label?: string
  /**
   * The total number of pages, used to calculate the number of items to show at a given time. When `0`, all items are shown on the first click.
   *
   * @default 0
   */
  pages?: number
  /**
   * The items to render in the group. Each item takes `text`, optional `leadingVisual`, `trailingVisual`, and `trailingAction`, plus any `NavList.Item` props.
   */
  items: GroupItem<As>[]
  /**
   * A function that returns a ReactNode to render for each item. If this is not provided, each item renders as a `NavList.Item`.
   */
  renderItem?: (item: GroupItem<As>) => React.ReactNode
}

export const GroupExpand = fixedForwardRef(
  <As extends React.ElementType = 'a'>(
    {label = 'Show more', pages = 0, items, renderItem, ...props}: NavListGroupExpandProps<As>,
    forwardedRef: React.ForwardedRef<HTMLButtonElement>,
  ) => {
    const [currentPage, setCurrentPage] = React.useState(0)
    const groupId = useId()
    // GroupExpand validates each item's `as` props at its boundary; widen the inner item to avoid rechecking them here.
    const InternalItem: React.ElementType = Item

    const itemsPerPage = items.length / pages
    const amountToShow = pages === 0 ? items.length : Math.ceil(itemsPerPage * currentPage)
    const focusTargetIndex = currentPage === 1 ? 0 : amountToShow - Math.floor(itemsPerPage)

    return (
      <>
        {currentPage > 0 ? (
          <>
            {items.map((itemArr, index) => {
              const {
                text,
                trailingVisual: TrailingVisualIcon,
                leadingVisual: LeadingVisualIcon,
                trailingAction,
                ...rest
              } = itemArr
              const {icon, label: actionLabel, ...actionProps} = trailingAction || {}
              const focusTarget = index === focusTargetIndex ? groupId : undefined

              if (index < amountToShow) {
                if (renderItem) {
                  return renderItem({
                    ...itemArr,
                    ['data-expand-focus-target']: focusTarget,
                  })
                }
                return (
                  <InternalItem {...rest} key={index} data-expand-focus-target={focusTarget}>
                    {LeadingVisualIcon ? (
                      <LeadingVisual>
                        <LeadingVisualIcon />
                      </LeadingVisual>
                    ) : null}
                    {text}
                    {TrailingVisualIcon ? (
                      <TrailingVisual>
                        <TrailingVisualIcon />
                      </TrailingVisual>
                    ) : null}
                    {trailingAction ? <TrailingAction {...actionProps} icon={icon} label={actionLabel || ''} /> : null}
                  </InternalItem>
                )
              }
            })}
          </>
        ) : null}

        {currentPage < pages || currentPage === 0 ? (
          <ActionList.Item
            as="button"
            aria-expanded="false"
            ref={forwardedRef}
            onSelect={() => {
              flushSync(() => {
                setCurrentPage(currentPage + 1)
              })
              const focusTarget: HTMLElement[] | null = Array.from(
                document.querySelectorAll(`[data-expand-focus-target="${groupId}"]`),
              )

              if (focusTarget.length > 0) {
                focusTarget[focusTarget.length - 1].focus()
              }
            }}
            {...props}
          >
            {label}
            <TrailingVisual>
              <PlusIcon />
            </TrailingVisual>
          </ActionList.Item>
        ) : null}
      </>
    )
  },
)

// ----------------------------------------------------------------------------
// NavList.GroupHeading

export type NavListGroupHeadingProps = ActionListGroupHeadingProps

/**
 * This is an alternative to the `title` prop on `NavList.Group`.
 * It was primarily added to allow links in group headings.
 */
const GroupHeadingImpl: React.FC<NavListGroupHeadingProps> = ({as, className, ...rest}) => {
  const headingLevel = React.useContext(NavListHeadingLevelContext)
  const resolvedAs = as ?? (headingLevel ? levelToHeadingTag(headingLevel + 1) : 'h3')
  return (
    <ActionList.GroupHeading
      as={resolvedAs}
      className={clsx(navListClasses.GroupHeading, className)}
      data-component="NavList.GroupHeading"
      headingWrapElement="li"
      {...rest}
    />
  )
}

const GroupHeading = asSlot(GroupHeadingImpl, ActionList.GroupHeading)

// ----------------------------------------------------------------------------
// Export

export const NavList = Object.assign(Root, {
  Description: ActionList.Description,
  Heading,
  Item,
  SubNav,
  LeadingVisual,
  TrailingVisual,
  TrailingAction,
  Divider,
  Group,
  GroupExpand,
  GroupHeading,
})
