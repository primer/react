import {clsx} from 'clsx'
import React, {type ForwardedRef, createContext, forwardRef, useContext} from 'react'
import classes from './Card.module.css'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'
import {useId} from '../hooks/useId'
import {useRegisterId, useRegisteredId, type RegisterId} from '../internal/hooks/useRegisteredId'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'

type CardContextValue = {titleId?: string; registerTitle?: RegisterId}
const CardContext = createContext<CardContextValue>({})

type CardAs = 'div' | 'section'

export type CardProps<As extends CardAs = 'div'> = PolymorphicProps<
  As,
  'div',
  {
    /** Optional className for the root element. */
    className?: string

    /** Internal padding: none (0px), condensed (8px), regular (16px), spacious (24px), normal (24px, or 16px in compact layout). @default 'normal' */
    padding?: 'none' | 'condensed' | 'regular' | 'spacious' | 'normal'

    /**
     * Whether to show the Card shadow. Set to false for a bordered, shadowless card in dense dashboards.
     * @default true
     */
    shadow?: boolean

    /**
     * Controls the border radius of the Card.
     * @default 'large'
     */
    borderRadius?: 'medium' | 'large'

    /**
     * Layout of the card. `compact` places the icon beside the content, removes its background container, and uses a
     * smaller heading and tighter spacing.
     * @default 'default'
     */
    layout?: 'default' | 'compact'

    /**
     * The contents of the card. Provide either direct `Card.*` subcomponents (for example `Card.Heading`,
     * `Card.Description`, `Card.Metadata`) for the predefined layout or a custom wrapper for free-form composition.
     * A custom wrapper fills the available card height, allowing a flex-column body with margin-top: auto on footer
     * actions. Grid parents stretch cards by default; when cards are wrapped in list items, consumers must also make
     * the cards fill those items. A card with no children will not render.
     */
    children: React.ReactNode
  }
>

type HeadingLevel = 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

type LinkProps = React.ComponentPropsWithoutRef<'a'> & {
  /**
   * Navigation destination. Place Card.Link inside Card.Heading. The native link supplies keyboard activation,
   * modifier-click, and browser context menus. Set fullCardHitArea to extend its hit area over the card; use only one
   * expanded Card.Link or Card.Button per card. Do not nest interactive controls inside the link. Secondary native
   * controls can be placed in Card.Action, Card.Metadata, or custom headers and footers; Card layers them above the
   * expanded hit area. When fullCardHitArea is enabled, keep wrappers between the link and Card unpositioned, and note
   * that other card text cannot be selected with a pointer. Leave fullCardHitArea disabled when text selection is
   * needed.
   */
  href: string
  /**
   * Expand the link's hit area over the entire card, with card-wide hover and keyboard focus indicators. By default,
   * only the link itself is clickable and receives a focus ring.
   * @default false
   */
  fullCardHitArea?: boolean
  /**
   * Descriptive link text, used as the accessible name rather than the entire card contents. Accepts native anchor
   * attributes and forwards its ref to the anchor.
   */
  children: React.ReactNode
}

type ButtonProps = React.ComponentPropsWithoutRef<'button'> & {
  /**
   * Expand the button's hit area over the entire card, with card-wide hover and keyboard focus indicators. By default,
   * only the button itself is clickable and receives a focus ring.
   * @default false
   */
  fullCardHitArea?: boolean
  /**
   * Descriptive action text. Place Card.Button inside Card.Heading for an action that does not navigate. The native
   * button supplies Enter/Space activation and disabled behavior. Consumers provide the accessible name and onClick
   * handler. Set fullCardHitArea for a whole-card action; use only one expanded Card.Link or Card.Button per card. Put
   * secondary controls outside the button, in Card.Action, Card.Metadata, or custom headers and footers. When
   * fullCardHitArea is enabled, keep wrappers between the button and Card unpositioned. Accepts native button
   * attributes and forwards its ref to the button.
   */
  children: React.ReactNode
}

type HeadingProps = React.ComponentPropsWithoutRef<'h3'> & {
  /**
   * The heading level to render. When the parent Card uses `as="section"`, the heading's `id` is automatically wired
   * to the section's `aria-labelledby`.
   * @default 'h3'
   */
  as?: HeadingLevel
  /** The heading content. */
  children: React.ReactNode
}

type DescriptionProps = React.ComponentPropsWithoutRef<'p'> & {
  /**
   * Card description. Rendered as a `<p>`, so keep it to flowing text.
   */
  children: React.ReactNode
}

type IconProps = {
  /**
   * An Octicon or custom SVG icon to render
   */
  icon: React.ElementType
  /**
   * Accessible label for the icon. When omitted, the icon is treated as decorative.
   */
  'aria-label'?: string
  className?: string
}

type ImageProps = React.ComponentPropsWithoutRef<'img'> & {
  /**
   * The image source URL
   */
  src: string
  /**
   * Alt text for accessibility. Defaults to an empty string, which marks the image as decorative.
   * @default ''
   */
  alt?: string
}

type ActionProps = {
  /** Interactive control for the top-right corner of the card. */
  children: React.ReactNode
}

type MetadataProps = React.ComponentPropsWithoutRef<'div'> & {
  /**
   * Metadata row at the bottom of the card. Any content works: text, icons,
   * a `Label`, an `Octicon`.
   */
  children: React.ReactNode
}

function CardComponent<As extends CardAs>(
  props: CardProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref: ForwardedRef<any>,
) {
  const {
    children,
    className,
    padding = 'normal',
    shadow = true,
    borderRadius = 'large',
    layout = 'default',
    as = 'div',
    ...rest
  } = props as CardProps<CardAs>
  const Component = as as React.ElementType
  const generatedId = useId()
  const titleId = as === 'section' ? generatedId : undefined
  const consistentIdReferences = useConsistentIdReferences()

  let icon: React.ReactNode = null
  let image: React.ReactNode = null
  let heading: React.ReactElement<HeadingProps> | null = null
  let description: React.ReactNode = null
  let metadata: React.ReactNode = null
  let menu: React.ReactNode = null

  const childArray = React.Children.toArray(children)

  for (const child of childArray) {
    if (!React.isValidElement(child)) continue

    if (child.type === CardIcon) {
      icon = child
    } else if (child.type === CardImage) {
      image = child
    } else if (child.type === CardHeading) {
      heading = child as React.ReactElement<HeadingProps>
    } else if (child.type === CardDescription) {
      description = child
    } else if (child.type === CardMetadata) {
      metadata = child
    } else if (child.type === CardAction) {
      menu = child
    }
  }

  const hasSlotChildren = icon || image || heading || description || metadata || menu
  const [registeredTitleId, registerTitle] = useRegisteredId(hasSlotChildren ? undefined : titleId)

  // Auto-wire aria-labelledby when as="section" unless consumer provides their own. Structured content has its heading
  // as a direct child; custom content can render `Card.Heading` anywhere, so it registers its id once rendered.
  if (as === 'section' && !('aria-label' in props) && !('aria-labelledby' in props)) {
    const headingId = consistentIdReferences
      ? (heading?.props.id ?? titleId)
      : // primer_react_consistent_id_references off: the label doesn't follow a consumer id on Card.Heading
        titleId
    ;(rest as Record<string, unknown>)['aria-labelledby'] = heading ? headingId : registeredTitleId
  }

  const isEmpty = !hasSlotChildren && childArray.length === 0

  if (isEmpty) {
    return null
  }

  if (!hasSlotChildren) {
    return (
      <CardContext.Provider value={{titleId, registerTitle}}>
        <Component
          ref={ref}
          className={clsx(classes.Card, className)}
          data-component="Card"
          data-content="custom"
          data-padding={padding}
          data-shadow={shadow}
          data-border-radius={borderRadius}
          data-layout={layout}
          {...rest}
        >
          {children}
        </Component>
      </CardContext.Provider>
    )
  }

  return (
    <CardContext.Provider value={{titleId}}>
      <Component
        ref={ref}
        className={clsx(classes.Card, className)}
        data-component="Card"
        data-content="structured"
        data-has-header={Boolean(image || icon)}
        data-padding={padding}
        data-shadow={shadow}
        data-border-radius={borderRadius}
        data-layout={layout}
        {...rest}
      >
        {(image || icon) && (
          <div className={clsx(classes.CardHeader, image && classes.CardHeaderEdgeToEdge)}>{image || icon}</div>
        )}
        <div className={classes.CardBody}>
          <div className={classes.CardContent}>
            {heading}
            {description}
          </div>
          {metadata ? <div className={classes.CardMetadataContainer}>{metadata}</div> : null}
        </div>
        {menu ? <div className={classes.CardAction}>{menu}</div> : null}
      </Component>
    </CardContext.Provider>
  )
}

CardComponent.displayName = 'Card'

const CardImpl = fixedForwardRef(CardComponent)

/** The ref targets the span containing the icon. */
const CardIcon = forwardRef<HTMLSpanElement, IconProps>(function CardIcon(
  {icon: IconComponent, 'aria-label': ariaLabel, className},
  ref,
) {
  return (
    <span
      ref={ref}
      className={clsx(classes.CardIcon, className)}
      data-component="Card.Icon"
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
    >
      <IconComponent />
    </span>
  )
})

CardIcon.displayName = 'Card.Icon'

/** The ref targets the image element. */
const CardImage = forwardRef<HTMLImageElement, ImageProps>(function CardImage(
  {src, alt = '', className, ...rest},
  ref,
) {
  return (
    <img
      {...rest}
      ref={ref}
      src={src}
      alt={alt}
      className={clsx(classes.CardImage, className)}
      data-component="Card.Image"
    />
  )
})

CardImage.displayName = 'Card.Image'

/**
 * Heading shown at the top of a Card.
 *
 * When the parent Card uses `as="section"`, the heading's `id` is
 * automatically wired to the section's `aria-labelledby`.
 */
const CardHeading = forwardRef<HTMLHeadingElement, HeadingProps>(function CardHeading(
  {as: Component = 'h3', children, className, id, ...rest},
  ref,
) {
  const {titleId, registerTitle} = useContext(CardContext)
  const consistentIdReferences = useConsistentIdReferences()
  useRegisterId(
    registerTitle,
    consistentIdReferences
      ? (id ?? titleId)
      : // primer_react_consistent_id_references off: the label doesn't follow a consumer id
        titleId,
  )
  return (
    <Component
      {...rest}
      ref={ref}
      id={id ?? titleId}
      className={clsx(classes.CardHeading, className)}
      data-component="Card.Heading"
    >
      {children}
    </Component>
  )
})

CardHeading.displayName = 'Card.Heading'

/**
 * Place inside Card.Heading and set fullCardHitArea for whole-card navigation.
 * Keep secondary controls outside the link, in Card.Action or Card.Metadata.
 */
const CardLink = forwardRef<HTMLAnchorElement, LinkProps>(function CardLink(
  {children, className, fullCardHitArea = false, ...rest},
  ref,
) {
  return (
    <a
      {...rest}
      ref={ref}
      className={clsx(classes.CardPrimaryAction, className)}
      data-component="Card.Link"
      data-full-card-hit-area={fullCardHitArea}
    >
      {children}
    </a>
  )
})

CardLink.displayName = 'Card.Link'

/**
 * Place inside Card.Heading and set fullCardHitArea for a whole-card action.
 * Native button semantics provide Enter, Space, and disabled support.
 */
const CardButton = forwardRef<HTMLButtonElement, ButtonProps>(function CardButton(
  {className, type = 'button', fullCardHitArea = false, ...rest},
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type === 'submit' ? 'submit' : type === 'reset' ? 'reset' : 'button'}
      className={clsx(classes.CardPrimaryAction, className)}
      data-component="Card.Button"
      data-full-card-hit-area={fullCardHitArea}
    />
  )
})

CardButton.displayName = 'Card.Button'

const CardDescription = forwardRef<HTMLParagraphElement, DescriptionProps>(function CardDescription(
  {children, className, ...rest},
  ref,
) {
  return (
    <p {...rest} ref={ref} className={clsx(classes.CardDescription, className)} data-component="Card.Description">
      {children}
    </p>
  )
})

CardDescription.displayName = 'Card.Description'

/**
 * Top-right slot for a single interactive control.
 *
 * Give the control a label that names the card (e.g. `"More options for
 * Project Alpha"`, not just `"More options"`) so users can tell which card
 * the action applies to when several cards are visible.
 */
function CardAction({children}: ActionProps) {
  return <div data-component="Card.Action">{children}</div>
}

CardAction.displayName = 'Card.Action'

const CardMetadata = forwardRef<HTMLDivElement, MetadataProps>(function CardMetadata(
  {children, className, ...rest},
  ref,
) {
  return (
    <div {...rest} ref={ref} className={clsx(classes.CardMetadataItem, className)} data-component="Card.Metadata">
      {children}
    </div>
  )
})

CardMetadata.displayName = 'Card.Metadata'

export {CardImpl, CardIcon, CardImage, CardHeading, CardLink, CardButton, CardDescription, CardAction, CardMetadata}
export type {LinkProps as CardLinkProps, ButtonProps as CardButtonProps}
export type {HeadingProps as CardHeadingProps}
export type {DescriptionProps as CardDescriptionProps}
export type {IconProps as CardIconProps}
export type {ImageProps as CardImageProps}
export type {ActionProps as CardActionProps}
export type {MetadataProps as CardMetadataProps}
