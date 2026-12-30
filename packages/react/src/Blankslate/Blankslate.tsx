import {clsx} from 'clsx'
import React, {useMemo} from 'react'
import {Button} from '../Button'
import {useFeatureFlag} from '../FeatureFlags'
import Link from '../Link'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {RenderPart} from '../internal/components/RenderPart'
import {
  validateRenderProp,
  type PartRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import {Provider, useBlankslate, useBlankslateState, type BlankslateState} from './BlankslateContext'
import classes from './Blankslate.module.css'

type DefaultRenderingProps<Element extends React.ElementType> = {
  as?: never
  render?: PartRenderProp<React.ComponentPropsWithRef<Element>, BlankslateState>
  ref?: React.Ref<React.ComponentRef<Element>>
}

// Keep the legacy-compatible signature last so ComponentProps remains usable by existing wrappers.
type CompatibleComponent<Element extends React.ElementType, OwnProps, Props> = PolymorphicRenderComponent<
  Element,
  OwnProps,
  React.ComponentPropsWithRef<Element>,
  BlankslateState
> & {
  (props: Props): React.ReactElement | null
}

type BlankslateOwnProps = {
  /**
   * Add a border around this component
   */
  border?: boolean

  /**
   * Class name(s) for custom styling, applied to the blankslate element
   */
  className?: string

  /**
   * Constrain the maximum width of this component
   */
  narrow?: boolean

  /**
   * Increase the padding of this component
   */
  spacious?: boolean

  /**
   * Specify the size of this component
   *
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large'
}

type BlankslateProps = React.HTMLAttributes<HTMLElement> & BlankslateOwnProps & DefaultRenderingProps<'div'>
type BlankslateRenderProps = React.ComponentPropsWithRef<'div'>
type BlankslatePolymorphicProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  BlankslateOwnProps,
  BlankslateRenderProps,
  BlankslateState,
  As
>

function validateRendering(name: string, as: unknown, render: unknown) {
  if (as !== undefined && render !== undefined) {
    throw new Error(`${name} accepts either \`as\` or \`render\`, not both.`)
  }
  validateRenderProp(name, as, render)
}

function withoutComponentIdentifier<Props extends object>(props: Props) {
  const forwarded: Props & {'data-component'?: unknown} = {...props}
  delete forwarded['data-component']
  return forwarded
}

const Blankslate = React.forwardRef<HTMLDivElement, BlankslatePolymorphicProps>(function Blankslate(
  {as, render, border, children, narrow, spacious, className, size = 'medium', ...rest},
  ref,
) {
  validateRendering('Blankslate', as, render)
  const compactDefault = useFeatureFlag('primer_react_blankslate_compact_default')
  const value = useMemo(() => {
    return {
      size,
      compactDefault,
      state: {
        size: compactDefault && size === 'small' ? 'medium' : size,
        border: Boolean(border),
        narrow: Boolean(narrow),
        spacious: Boolean(spacious),
      },
    }
  }, [size, compactDefault, border, narrow, spacious])

  return (
    <Provider value={value}>
      <RenderPart<BlankslateRenderProps, BlankslateState>
        {...rest}
        ref={ref}
        className={classes.Container}
        partOptions={{name: 'Blankslate', as: as ?? 'div', render, state: value.state, dataComponent: null}}
      >
        <div
          className={clsx(classes.Blankslate, className)}
          data-component="Blankslate"
          data-border={border ? '' : undefined}
          data-narrow={narrow ? '' : undefined}
          data-spacious={spacious ? '' : undefined}
          data-compact-default={compactDefault ? '' : undefined}
          data-size={compactDefault && size === 'small' ? 'medium' : size}
        >
          {children}
        </div>
      </RenderPart>
    </Provider>
  )
}) as CompatibleComponent<'div', BlankslateOwnProps, BlankslateProps>

type BlankslateVisualProps<As extends React.ElementType = never> = [As] extends [never]
  ? React.HTMLAttributes<HTMLElement> & DefaultRenderingProps<'span'>
  : PolymorphicRenderProps<'span', object, React.ComponentPropsWithRef<'span'>, BlankslateState, As>

const Visual = React.forwardRef<HTMLSpanElement, BlankslateVisualProps<'span'>>(function Visual(
  {as, render, className, ...rest},
  ref,
) {
  const state = useBlankslateState()
  validateRendering('Blankslate.Visual', as, render)
  return (
    <RenderPart
      {...withoutComponentIdentifier(rest)}
      ref={ref}
      className={clsx('Blankslate-Visual', classes.Visual, className)}
      partOptions={{name: 'Blankslate.Visual', as: as ?? 'span', render, state}}
    />
  )
}) as CompatibleComponent<'span', object, BlankslateVisualProps>

type HeadingElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
type BlankslateTitleOwnProps = {
  /**
   * The heading level to render
   *
   * @default 'h2'
   */
  as?: HeadingElement
}

type BlankslateTitleProps<As extends HeadingElement = 'h2'> = PolymorphicRenderProps<
  'h2',
  BlankslateTitleOwnProps,
  React.ComponentPropsWithRef<'h2'>,
  BlankslateState,
  As
>
type BlankslateHeadingProps<As extends HeadingElement = never> = [As] extends [never]
  ? React.HTMLAttributes<HTMLElement> & BlankslateTitleOwnProps & {ref?: React.Ref<HTMLHeadingElement>; render?: never}
  : BlankslateTitleProps<As>

const HeadingPart = React.forwardRef<
  HTMLHeadingElement,
  BlankslateTitleProps & {componentName: 'Blankslate.Title' | 'Blankslate.Heading'}
>(function HeadingPart({as, render, className, componentName, ...rest}, ref) {
  const state = useBlankslateState()
  validateRendering(componentName, as, render)
  return (
    <RenderPart
      {...withoutComponentIdentifier(rest)}
      ref={ref}
      className={clsx('Blankslate-Heading', classes.Heading, className)}
      partOptions={{name: componentName, as: as ?? 'h2', render, state}}
    />
  )
})

const Title = React.forwardRef<HTMLHeadingElement, BlankslateTitleProps>(function Title(props, ref) {
  return <HeadingPart {...props} ref={ref} componentName="Blankslate.Title" />
}) as PolymorphicRenderComponent<
  'h2',
  BlankslateTitleOwnProps,
  React.ComponentPropsWithRef<'h2'>,
  BlankslateState,
  HeadingElement
>

const Heading = React.forwardRef<HTMLHeadingElement, BlankslateTitleProps>(function Heading(props, ref) {
  return <HeadingPart {...props} ref={ref} componentName="Blankslate.Heading" />
}) as typeof Title & {
  (props: BlankslateHeadingProps): React.ReactElement | null
}

type BlankslateDescriptionProps<As extends React.ElementType = never> = [As] extends [never]
  ? React.HTMLAttributes<HTMLElement> & DefaultRenderingProps<'p'>
  : PolymorphicRenderProps<'p', object, React.ComponentPropsWithRef<'p'>, BlankslateState, As>

const Description = React.forwardRef<HTMLParagraphElement, BlankslateDescriptionProps<'p'>>(function Description(
  {as, render, className, ...rest},
  ref,
) {
  const state = useBlankslateState()
  validateRendering('Blankslate.Description', as, render)
  return (
    <RenderPart
      {...withoutComponentIdentifier(rest)}
      ref={ref}
      className={clsx('Blankslate-Description', classes.Description, className)}
      partOptions={{name: 'Blankslate.Description', as: as ?? 'p', render, state}}
    />
  )
}) as CompatibleComponent<'p', object, BlankslateDescriptionProps>

type HrefElement<Href extends string | undefined> = string extends Href
  ? HTMLAnchorElement | HTMLButtonElement
  : Href extends '' | undefined
    ? HTMLButtonElement
    : HTMLAnchorElement

type HrefRenderProps<Href extends string | undefined> = React.AnchorHTMLAttributes<HrefElement<Href>> & {
  ref?: React.Ref<HrefElement<Href>>
}

type BlankslateActionLinkProps<Href extends string | undefined = string> = HrefRenderProps<Href> & {
  /** A nonempty destination renders an anchor. An empty string keeps the legacy button behavior. */
  href: Href
  as?: never
  render?: PartRenderProp<HrefRenderProps<Href>, BlankslateState>
}

type LegacyActionProps =
  | (React.ComponentPropsWithoutRef<'button'> & {href?: never})
  | React.PropsWithChildren<{href: string}>

type BlankslatePrimaryActionProps<As extends React.ElementType = never> = [As] extends [never]
  ? LegacyActionProps
  :
      | (PolymorphicRenderProps<'button', object, React.ComponentPropsWithRef<'button'>, BlankslateState, As> &
          ([As] extends ['button'] ? {href?: never} : object))
      | BlankslateActionLinkProps

type BlankslateActionComponent = {
  <Href extends string | undefined>(props: BlankslateActionLinkProps<Href>): React.ReactElement | null
} & PolymorphicRenderComponent<'button', object, React.ComponentPropsWithRef<'button'>, BlankslateState> & {
    (props: LegacyActionProps & {as?: never; render?: never; ref?: never}): React.ReactElement | null
  }

type BlankslateActionsProps<As extends React.ElementType = never> = [As] extends [never]
  ? React.HTMLAttributes<HTMLDivElement> & DefaultRenderingProps<'div'>
  : PolymorphicRenderProps<'div', object, React.ComponentPropsWithRef<'div'>, BlankslateState, As>

const Actions = React.forwardRef<HTMLDivElement, BlankslateActionsProps<'div'>>(function Actions(
  {as, render, className, ...props},
  ref,
) {
  const state = useBlankslateState()
  validateRendering('Blankslate.Actions', as, render)
  return (
    <RenderPart
      {...withoutComponentIdentifier(props)}
      ref={ref}
      className={clsx(classes.Action, classes.Actions, className)}
      partOptions={{name: 'Blankslate.Actions', as: as ?? 'div', render, state}}
    />
  )
}) as CompatibleComponent<'div', object, BlankslateActionsProps>

type BlankslateDefaultActionProps<As extends React.ElementType = never> = BlankslatePrimaryActionProps<As>

type ActionRenderProps = React.ButtonHTMLAttributes<HTMLElement> &
  React.AnchorHTMLAttributes<HTMLElement> & {ref?: React.Ref<HTMLElement>}

type ButtonActionProps = ActionRenderProps & {
  as?: 'button' | 'a'
  render?: PartRenderProp<ActionRenderProps, BlankslateState>
  variant: 'primary' | 'default'
  componentName: string
}

const ButtonAction = React.forwardRef<HTMLElement, ButtonActionProps>(function ButtonAction(
  {as, render, href, variant, componentName, ...props},
  ref,
) {
  const {size, compactDefault, state} = useBlankslate()
  const controlRef = useMergedRefs(ref, undefined)
  validateRendering(componentName, as, render)
  const Component = as ?? (href ? 'a' : 'button')
  return (
    <div className={clsx('Blankslate-Action', classes.Action, classes.ButtonAction)} data-component={componentName}>
      {render !== undefined ? (
        <RenderPart<ActionRenderProps, BlankslateState>
          type={Component === 'button' ? 'button' : undefined}
          {...props}
          href={href}
          ref={controlRef}
          partOptions={{name: componentName, as: Component, render, state, dataComponent: null}}
        />
      ) : (
        <Button
          {...props}
          ref={controlRef}
          as={Component}
          href={href}
          variant={variant}
          size={!compactDefault && size === 'small' ? 'small' : undefined}
        />
      )}
    </div>
  )
})

const PrimaryAction = React.forwardRef<HTMLElement, Omit<ButtonActionProps, 'variant' | 'componentName'>>(
  function PrimaryAction(props, ref) {
    return <ButtonAction {...props} ref={ref} variant="primary" componentName="Blankslate.PrimaryAction" />
  },
) as BlankslateActionComponent

const DefaultAction = React.forwardRef<HTMLElement, Omit<ButtonActionProps, 'variant' | 'componentName'>>(
  function DefaultAction(props, ref) {
    return <ButtonAction {...props} ref={ref} variant="default" componentName="Blankslate.DefaultAction" />
  },
) as BlankslateActionComponent

type BlankslateLinkOwnProps = {
  /** Destination for the link. Supply a destination when rendering an anchor. */
  href?: string
}

type BlankslateLinkProps<As extends React.ElementType = never> = [As] extends [never]
  ? React.AnchorHTMLAttributes<HTMLAnchorElement> & {href: string} & DefaultRenderingProps<'a'>
  : PolymorphicRenderProps<'a', BlankslateLinkOwnProps, React.ComponentPropsWithRef<'a'>, BlankslateState, As>

const SecondaryAction = React.forwardRef<HTMLAnchorElement, BlankslateLinkProps<'a'>>(function SecondaryAction(
  {as, render, ...props},
  ref,
) {
  const state = useBlankslateState()
  validateRendering('Blankslate.Link', as, render)
  return (
    <div className={clsx('Blankslate-Action', classes.Action)} data-component="Blankslate.SecondaryAction">
      {render !== undefined ? (
        <RenderPart
          {...props}
          ref={ref}
          partOptions={{name: 'Blankslate.Link', as: 'a', render, state, dataComponent: null}}
        />
      ) : (
        <Link {...props} as={as ?? 'a'} ref={ref} />
      )}
    </div>
  )
}) as CompatibleComponent<'a', BlankslateLinkOwnProps, BlankslateLinkProps>

/**
 * @deprecated Use BlankslateLinkProps instead.
 */
type BlankslateSecondaryActionProps = BlankslateLinkProps

export {Blankslate, Visual, Title, Heading, Description, Actions, PrimaryAction, DefaultAction, SecondaryAction}
export type {
  BlankslateProps,
  BlankslatePolymorphicProps,
  BlankslateState,
  BlankslateVisualProps,
  BlankslateTitleProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslateActionsProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
}
