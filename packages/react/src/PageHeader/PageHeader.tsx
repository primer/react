import React, {useEffect, useRef} from 'react'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {isResponsiveValue} from '../hooks/useResponsiveValue'
import Heading from '../Heading'
import type {HeadingProps} from '../Heading'
import {ArrowLeftIcon} from '@primer/octicons-react'
import type {LinkProps as BaseLinkProps} from '../Link'
import Link from '../Link'
import {getResponsiveAttributes} from '../internal/utils/getResponsiveAttributes'

import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import {areAllValuesTheSame, haveRegularAndWideSameValue} from '../utils/getBreakpointDeclarations'
import {warning} from '../utils/warning'
import {useMergedRefs} from '../hooks'
import type {AriaRole, WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {clsx} from 'clsx'

import classes from './PageHeader.module.css'
import {isSlot} from '../utils/is-slot'

// Types that are shared between PageHeader children components
export type ChildrenPropTypes = {
  /** Class name for custom styling. */
  className?: string
  /**
   * Whether the content is hidden. Accepts a responsive value to hide it at specific viewport widths.
   * `PageHeader.ContextArea`, `PageHeader.ContextBar`, `PageHeader.ContextAreaActions`, and `PageHeader.ParentLink` are hidden on regular and wide viewports by default. `PageHeader.LeadingAction` and `PageHeader.TrailingAction` are hidden on narrow viewports by default.
   * @default false
   */
  hidden?: boolean | ResponsiveValue<boolean>
}

// Default state for the `visible` prop when a sub component is only visible on narrow viewport
const hiddenOnRegularAndWide = {
  narrow: false,
  regular: true,
  wide: true,
}

// Default state for the `visible` prop when a sub component is visible on regular and wide viewport
const hiddenOnNarrow = {
  narrow: true,
  regular: false,
  wide: false,
}

// Root
// -----------------------------------------------------------------------------
export type PageHeaderProps = {
  /** A unique label for the rendered landmark. */
  'aria-label'?: React.AriaAttributes['aria-label']
  /**
   * Change the root node to another HTML element or custom component.
   * @default 'div'
   */
  as?: React.ElementType | 'header' | 'div'
  /** Class name for custom styling. */
  className?: string
  /** The ARIA role to assign to the top-level node of this component. */
  role?: AriaRole
  /**
   * Whether to render a border below the PageHeader. The border is not rendered if the PageHeader has a `PageHeader.Navigation` child that is not hidden at the current breakpoint.
   */
  hasBorder?: boolean
}

const Root = React.forwardRef<HTMLDivElement, React.PropsWithChildren<PageHeaderProps>>(
  ({children, className, as: BaseComponent = 'div', 'aria-label': ariaLabel, role, hasBorder}, forwardedRef) => {
    const rootRef = useRef<HTMLDivElement>(null)
    const mergedRef = useMergedRefs(rootRef, forwardedRef)

    // Hoist title size + navigation visibility off children onto the root so
    // styling can use plain attribute selectors instead of `:has()`. We descend
    // into fragments so this matches the previous DOM-based `:has()` selectors,
    // which saw through fragment wrappers. `titleVariant` stays undefined when
    // no TitleArea is rendered so the root doesn't emit title sizing in that case.
    //
    // Scope of the walk: only direct children and children nested inside
    // `React.Fragment` are inspected. Unlike the old `:has()` selectors — which
    // matched a slot at *any* depth in the rendered subtree — we intentionally do
    // NOT descend into host elements (`<div>…`) or custom wrapper components. This
    // is safe because `PageHeader.TitleArea`/`Navigation` are compound-component
    // slots: they are only supported as direct children (optionally via fragments
    // or conditional/mapped expressions, which `React.Children.toArray` flattens).
    // Wrapping a slot in an arbitrary element is not a supported usage — the
    // component's other slot logic (e.g. the direct-children scan in
    // `validateInteractiveElementsInTitle` below) already assumes this — so the
    // narrower traversal preserves supported behavior while avoiding an expensive
    // deep tree walk on every render.
    //
    // We return the hoisted state (rather than mutating closure variables) so
    // TypeScript's control-flow analysis keeps the correct types at the usage
    // sites below — a value mutated inside a closure stays narrowed to its
    // initializer (e.g. `hasNavigation` would otherwise be typed as `false`).
    type HoistedChildState = {
      titleVariant?: TitleAreaProps['variant']
      hasNavigation: boolean
      navigationHidden?: NavigationProps['hidden']
    }
    const hoistChildState = (nodes: React.ReactNode): HoistedChildState => {
      const result: HoistedChildState = {hasNavigation: false}
      for (const child of React.Children.toArray(nodes)) {
        if (!React.isValidElement(child)) continue
        if (child.type === React.Fragment) {
          const nested = hoistChildState((child.props as {children?: React.ReactNode}).children)
          if (nested.titleVariant !== undefined) result.titleVariant = nested.titleVariant
          if (nested.hasNavigation) {
            result.hasNavigation = true
            result.navigationHidden = nested.navigationHidden
          }
        } else if (child.type === TitleArea) {
          result.titleVariant = (child.props as TitleAreaProps).variant ?? 'medium'
        } else if (child.type === Navigation) {
          result.hasNavigation = true
          result.navigationHidden = (child.props as NavigationProps).hidden ?? false
        }
      }
      return result
    }
    const {titleVariant, hasNavigation, navigationHidden} = hoistChildState(children)

    const isInteractive = (element: HTMLElement) => {
      return (
        ['a', 'button'].some(selector => element.matches(selector)) ||
        (element.hasAttribute('role') && element.getAttribute('role') === 'button') ||
        (element.hasAttribute('link') && element.getAttribute('role') === 'link') ||
        (element.hasAttribute('tabindex') && element.tabIndex >= 0)
      )
    }

    useEffect(
      function validateInteractiveElementsInTitle() {
        if (!__DEV__) return

        let hasContextArea = false
        let hasLeadingAction = false

        if (!rootRef.current || rootRef.current.children.length <= 0) return
        const titleArea = Array.from(rootRef.current.children as HTMLCollection).find(child => {
          return child instanceof HTMLElement && child.getAttribute('data-component') === 'TitleArea'
        })

        // It is very unlikely to have a PageHeader without a TitleArea, but we still want to make sure we don't break the page if that happens.
        if (!titleArea) return

        for (const child of React.Children.toArray(children)) {
          if (React.isValidElement(child) && (child.type === ContextArea || isSlot(child, ContextArea))) {
            hasContextArea = true
          }
          if (React.isValidElement(child) && (child.type === LeadingAction || isSlot(child, LeadingAction))) {
            hasLeadingAction = true
          }
        }
        // Check if TitleArea has any interactive children or grandchildren.
        const hasInteractiveContent = Array.from(titleArea.childNodes).some(child => {
          return (
            (child instanceof HTMLElement && isInteractive(child)) ||
            Array.from(child.childNodes).some(child => {
              return child instanceof HTMLElement && isInteractive(child)
            })
          )
        })
        // PageHeader.TitleArea is be the first element in the DOM even when it is not visually the first.
        // Motivation behind this rule to make sure context area and leading action (if they exist) are always rendered after the title (a heading tag)
        // so that screen reader users who are navigating via heading menu won't miss these actions.
        warning(
          hasInteractiveContent && (hasContextArea || hasLeadingAction),
          'When PageHeader.ContextArea or PageHeader.LeadingAction is present, we recommended not to include any interactive items in the PageHeader.TitleArea to make sure the focus order is logical.',
        )
      },
      [children],
    )

    return (
      <BaseComponent
        ref={mergedRef}
        className={clsx(classes.PageHeader, className)}
        data-component="PageHeader"
        data-has-border={hasBorder ? 'true' : undefined}
        data-has-nav={hasNavigation ? '' : undefined}
        {...getResponsiveAttributes('title-size-variant', titleVariant)}
        {...getNavHiddenDataAttributes(navigationHidden)}
        aria-label={ariaLabel}
        role={role}
      >
        {children}
      </BaseComponent>
    )
  },
) as PolymorphicForwardRefComponent<'div', PageHeaderProps>

// PageHeader.ContextArea : Only visible on narrow viewports by default to provide user context of where they are at their journey. `hidden` prop available
// to manage their custom visibility but consumers should be careful if they choose to hide this on narrow viewports.
// PageHeader.ContextArea Sub Components: PageHeader.ParentLink, PageHeader.ContextBar, PageHeader.ContextAreaActions
// ---------------------------------------------------------------------
const ContextArea = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(function ContextArea(
  {children, className, hidden = hiddenOnRegularAndWide},
  forwardedRef,
) {
  return (
    <div
      ref={forwardedRef}
      className={clsx(classes.ContextArea, className)}
      data-component="PageHeader.ContextArea"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </div>
  )
}) as WithSlotMarker<
  React.ForwardRefExoticComponent<React.PropsWithChildren<ChildrenPropTypes> & React.RefAttributes<HTMLDivElement>>
>

ContextArea.__SLOT__ = Symbol('PageHeader.ContextArea')

type LinkProps = Pick<
  React.AnchorHTMLAttributes<HTMLAnchorElement> & BaseLinkProps,
  'download' | 'href' | 'hrefLang' | 'media' | 'ping' | 'rel' | 'target' | 'type' | 'referrerPolicy' | 'as'
> & {
  /** A label for the link. */
  'aria-label'?: React.AriaAttributes['aria-label']
}
export type ParentLinkProps = React.PropsWithChildren<ChildrenPropTypes & LinkProps>

// PageHeader.ParentLink : Only visible on narrow viewports by default to let users navigate up in the hierarchy.
const ParentLink = React.forwardRef<HTMLAnchorElement, ParentLinkProps>(
  ({children, className, href, 'aria-label': ariaLabel, as = 'a', hidden = hiddenOnRegularAndWide, ...rest}, ref) => {
    return (
      <>
        <Link
          ref={ref}
          as={as}
          aria-label={ariaLabel}
          muted
          className={clsx(classes.ParentLink, className)}
          data-component="PageHeader.ParentLink"
          {...getHiddenDataAttributes(hidden)}
          href={href}
          {...rest}
        >
          <ArrowLeftIcon />
          <div>{children}</div>
        </Link>
      </>
    )
  },
) as PolymorphicForwardRefComponent<'a', ParentLinkProps>
ParentLink.displayName = 'ParentLink'

// ContextBar
// Generic slot for any component above the title region. Use it for custom breadcrumbs and other navigation elements instead of ParentLink.
// ---------------------------------------------------------------------

const ContextBar = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(function ContextBar(
  {children, className, hidden = hiddenOnRegularAndWide},
  forwardedRef,
) {
  return (
    <div
      ref={forwardedRef}
      className={clsx(classes.ContextBar, className)}
      data-component="PageHeader.ContextBar"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </div>
  )
})

// ContextAreaActions
// ---------------------------------------------------------------------
const ContextAreaActions = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(
  function ContextAreaActions({children, className, hidden = hiddenOnRegularAndWide}, forwardedRef) {
    return (
      <div
        ref={forwardedRef}
        className={clsx(classes.ContextAreaActions, className)}
        data-component="PageHeader.ContextAreaActions"
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
)

export type TitleAreaProps = {
  /**
   * The title size. `'medium'` is the most common page title size and suits static titles in most situations. Use `'large'` for user-generated content such as issues, pull requests, or discussions. Use `'subtitle'` when a `PageHeader.Title` is already present in the page, such as in a `SplitPageLayout`.
   * @default 'medium'
   */
  variant?: 'subtitle' | 'medium' | 'large' | ResponsiveValue<'subtitle' | 'medium' | 'large'>
} & ChildrenPropTypes
// PageHeader.TitleArea: The main title area of the page. Visible on all viewports.
// PageHeader.TitleArea Sub Components: PageHeader.LeadingVisual, PageHeader.Title, PageTitle.TrailingVisual
// ---------------------------------------------------------------------

const TitleArea = React.forwardRef<HTMLDivElement, React.PropsWithChildren<TitleAreaProps>>(
  ({children, className, hidden = false, variant = 'medium'}, forwardedRef) => {
    return (
      <div
        className={clsx(classes.TitleArea, className)}
        ref={forwardedRef}
        data-component="TitleArea"
        {...getResponsiveAttributes('size-variant', variant)}
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
) as PolymorphicForwardRefComponent<'div', TitleAreaProps>
TitleArea.displayName = 'TitleArea'

// PageHeader.LeadingAction and PageHeader.TrailingAction should only be visible on regular viewports.
// So they come as hidden on narrow viewports by default and their visibility can be managed by their `hidden` prop.
const LeadingAction = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(
  function LeadingAction({children, className, hidden = hiddenOnNarrow}, forwardedRef) {
    return (
      <div
        ref={forwardedRef}
        className={clsx(classes.LeadingAction, className)}
        data-component="PH_LeadingAction"
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
) as WithSlotMarker<
  React.ForwardRefExoticComponent<React.PropsWithChildren<ChildrenPropTypes> & React.RefAttributes<HTMLDivElement>>
>

LeadingAction.__SLOT__ = Symbol('PageHeader.LeadingAction')

// This is reserved for only breadcrumbs.
const Breadcrumbs = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(function Breadcrumbs(
  {children, className, hidden = false},
  forwardedRef,
) {
  return (
    <div
      ref={forwardedRef}
      className={clsx(classes.Breadcrumbs, className)}
      data-component="PH_Breadcrumbs"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </div>
  )
})

// PageHeader.LeadingVisual and PageHeader.TrailingVisual should remain visible on narrow viewports.
const LeadingVisual = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(
  function LeadingVisual({children, className, hidden = false}, forwardedRef) {
    return (
      <div
        ref={forwardedRef}
        className={clsx(classes.LeadingVisual, className)}
        data-component="PH_LeadingVisual"
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
)

// TitleArea owns responsive sizing, so callers cannot override it with Heading's static variant.
export type TitleProps = Omit<HeadingProps, 'as' | 'variant' | 'hidden' | 'children' | 'className' | 'ref'> & {
  /**
   * Heading level to render. Standard heading attributes are forwarded to the rendered heading.
   * @default 'h2'
   */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
} & ChildrenPropTypes

const Title = React.forwardRef<HTMLHeadingElement, React.PropsWithChildren<TitleProps>>(
  ({children, className, hidden = false, as = 'h2', ...rest}, forwardedRef) => {
    return (
      <Heading
        ref={forwardedRef}
        {...mergeProps(
          {
            className: clsx(classes.Title, className),
            as,
          },
          rest,
        )}
        data-component="PH_Title"
        data-hidden={hidden}
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </Heading>
    )
  },
)
Title.displayName = 'Title'

// PageHeader.LeadingVisual and PageHeader.TrailingVisual should remain visible on narrow viewports.
const TrailingVisual = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(
  function TrailingVisual({children, className, hidden = false}, forwardedRef) {
    return (
      <div
        ref={forwardedRef}
        className={clsx(classes.TrailingVisual, className)}
        data-component="PH_TrailingVisual"
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
)

const TrailingAction = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(
  function TrailingAction({children, className, hidden = hiddenOnNarrow}, forwardedRef) {
    return (
      <div
        ref={forwardedRef}
        className={clsx(classes.TrailingAction, className)}
        data-component="PH_TrailingAction"
        {...getHiddenDataAttributes(hidden)}
      >
        {children}
      </div>
    )
  },
)

export type ActionsProps = React.PropsWithChildren<ChildrenPropTypes>

const Actions = React.forwardRef<HTMLDivElement, ActionsProps>(function Actions(
  {children, className, hidden = false},
  forwardedRef,
) {
  return (
    <div
      ref={forwardedRef}
      className={clsx(classes.Actions, className)}
      data-component="PH_Actions"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </div>
  )
})

// PageHeader.Description: The description area of the header. Visible on all viewports
const Description = React.forwardRef<HTMLDivElement, React.PropsWithChildren<ChildrenPropTypes>>(function Description(
  {children, className, hidden = false},
  forwardedRef,
) {
  return (
    <div
      ref={forwardedRef}
      className={clsx(classes.Description, className)}
      data-component="PageHeader.Description"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </div>
  )
})

export type NavigationProps = {
  /**
   * The HTML element used to render the navigation.
   * @default 'div'
   */
  as?: 'nav' | 'div'
  /** The `aria-label` for the navigation. Only applied when it is rendered as a `nav` element. */
  'aria-label'?: React.AriaAttributes['aria-label']
  /** The `aria-labelledby` for the navigation. Only applied when it is rendered as a `nav` element. */
  'aria-labelledby'?: React.AriaAttributes['aria-labelledby']
} & ChildrenPropTypes

type NavigationComponent = <As extends NonNullable<NavigationProps['as']> = 'div'>(
  props: React.PropsWithChildren<Omit<NavigationProps, 'as'> & {as?: As}> &
    React.RefAttributes<As extends 'nav' ? HTMLElement : HTMLDivElement>,
) => React.ReactElement | null

// PageHeader.Navigation: The local navigation area of the header. Visible on all viewports
const Navigation = React.forwardRef<HTMLElement, React.PropsWithChildren<NavigationProps>>(function Navigation(
  {
    children,
    className,
    hidden = false,
    as: BaseComponent = 'div',
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  },
  forwardedRef,
) {
  warning(
    BaseComponent === 'nav' && !ariaLabel && !ariaLabelledBy,
    'Use `aria-label` or `aria-labelledby` prop to provide an accessible label to the `nav` landmark for assistive technology',
  )

  return (
    <BaseComponent
      ref={forwardedRef as React.ForwardedRef<HTMLDivElement>}
      // Render `aria-label` and `aria-labelledby` only on `nav` elements
      aria-label={BaseComponent === 'nav' ? ariaLabel : undefined}
      aria-labelledby={BaseComponent === 'nav' ? ariaLabelledBy : undefined}
      className={clsx(classes.Navigation, className)}
      data-component="PH_Navigation"
      {...getHiddenDataAttributes(hidden)}
    >
      {children}
    </BaseComponent>
  )
}) as NavigationComponent

// Based on getBreakpointDeclarations, this function will return the
// correct data attribute for the given hidden value for CSS modules.
function getHiddenDataAttributes(
  isHidden: boolean | ResponsiveValue<boolean>,
  prefix: 'hidden' | 'nav-hidden' = 'hidden',
): Record<string, boolean | undefined> {
  const all = `data-${prefix}-all`
  const narrow = `data-${prefix}-narrow`
  const regular = `data-${prefix}-regular`
  const wide = `data-${prefix}-wide`

  if (isResponsiveValue(isHidden)) {
    const responsiveValue = isHidden

    // Build media queries with the giving cssProperty and mapFn
    const narrowMediaQuery =
      'narrow' in responsiveValue
        ? {
            [narrow]: responsiveValue.narrow || undefined,
          }
        : {}

    const regularMediaQuery =
      'regular' in responsiveValue
        ? {
            [regular]: responsiveValue.regular || undefined,
          }
        : {}

    const wideMediaQuery =
      'wide' in responsiveValue
        ? {
            [wide]: responsiveValue.wide || undefined,
          }
        : {}

    // check if all values are the same - this is not a recommended practice but we still should check for it
    if (areAllValuesTheSame(responsiveValue)) {
      // if all the values are the same, we can just use one of the value to determine the CSS property's value
      return {[all]: responsiveValue.narrow || undefined}
      // check if regular and wide have the same value, if so we can just return the narrow and regular media queries
    } else if (haveRegularAndWideSameValue(responsiveValue)) {
      return {
        ...narrowMediaQuery,
        ...regularMediaQuery,
      }
    } else {
      return {
        ...narrowMediaQuery,
        ...regularMediaQuery,
        ...wideMediaQuery,
      }
    }
  } else {
    // If the given value is not a responsive value
    return {[all]: isHidden || undefined}
  }
}

function getNavHiddenDataAttributes(isHidden: boolean | ResponsiveValue<boolean> | undefined) {
  if (isHidden === undefined) return undefined
  return getHiddenDataAttributes(isHidden, 'nav-hidden')
}

export const PageHeader = Object.assign(Root, {
  ContextArea,
  ParentLink,
  ContextBar,
  TitleArea,
  ContextAreaActions,
  LeadingAction,
  Breadcrumbs,
  LeadingVisual,
  Title,
  TrailingVisual,
  TrailingAction,
  Actions,
  Description,
  Navigation,
})

PageHeader.displayName = 'PageHeader'
