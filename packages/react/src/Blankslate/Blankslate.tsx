import {clsx} from 'clsx'
import {forwardRef, useMemo} from 'react'
import type React from 'react'
import {Button} from '../Button'
import {useFeatureFlag} from '../FeatureFlags'
import Link from '../Link'
import {Provider, useBlankslate} from './BlankslateContext'
import classes from './Blankslate.module.css'

type BlankslateProps = React.HTMLAttributes<HTMLElement> & {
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

function Blankslate({border, children, narrow, spacious, className, size = 'medium', ...rest}: BlankslateProps) {
  const compactDefault = useFeatureFlag('primer_react_blankslate_compact_default')
  const value = useMemo(() => {
    return {
      size,
      compactDefault,
    }
  }, [size, compactDefault])

  return (
    <Provider value={value}>
      <div {...rest} className={classes.Container}>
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
      </div>
    </Provider>
  )
}

type BlankslateVisualProps = React.HTMLAttributes<HTMLElement>

const Visual = forwardRef<HTMLSpanElement, BlankslateVisualProps>(function Visual({children, className, ...rest}, ref) {
  return (
    <span
      {...rest}
      ref={ref}
      className={clsx('Blankslate-Visual', classes.Visual, className)}
      data-component="Blankslate.Visual"
    >
      {children}
    </span>
  )
})

type BlankslateHeadingProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * The heading level to render
   *
   * @default 'h2'
   */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

const Heading = forwardRef<HTMLHeadingElement, BlankslateHeadingProps>(function Heading(
  {as: Component = 'h2', children, className, ...rest},
  ref,
) {
  return (
    <Component
      {...rest}
      ref={ref}
      className={clsx('Blankslate-Heading', classes.Heading, className)}
      data-component="Blankslate.Heading"
    >
      {children}
    </Component>
  )
})

type BlankslateDescriptionProps = React.HTMLAttributes<HTMLElement>

const Description = forwardRef<HTMLParagraphElement, BlankslateDescriptionProps>(function Description(
  {children, className, ...rest},
  ref,
) {
  return (
    <p
      {...rest}
      ref={ref}
      className={clsx('Blankslate-Description', classes.Description, className)}
      data-component="Blankslate.Description"
    >
      {children}
    </p>
  )
})

type BlankslatePrimaryActionProps =
  | (React.PropsWithChildren<{
      href?: never
    }> &
      React.ComponentPropsWithoutRef<'button'>)
  | React.PropsWithChildren<{
      /** Link to complete primary action. If defined, will render as an anchor instead of a button. */
      href: string
    }>

type BlankslatePrimaryActionLinkProps = Extract<BlankslatePrimaryActionProps, {href: string}>

type BlankslatePrimaryActionComponent = {
  (props: BlankslatePrimaryActionLinkProps & React.RefAttributes<HTMLAnchorElement>): React.ReactElement | null
  (
    props: Exclude<BlankslatePrimaryActionProps, BlankslatePrimaryActionLinkProps> &
      React.RefAttributes<HTMLButtonElement>,
  ): React.ReactElement | null
  (props: BlankslatePrimaryActionProps): React.ReactElement | null
}

/** The ref targets the rendered button, or the anchor when `href` is set. */
const PrimaryAction = forwardRef(function PrimaryAction(
  {children, href, ...props}: BlankslatePrimaryActionProps,
  ref: React.ForwardedRef<HTMLButtonElement | HTMLAnchorElement>,
) {
  const {size, compactDefault} = useBlankslate()
  return (
    <div className={clsx('Blankslate-Action', classes.Action)} data-component="Blankslate.PrimaryAction">
      <Button
        {...props}
        // Button cannot type a ref for a conditional `as`, so this ref must fit both elements.
        ref={ref as React.Ref<HTMLButtonElement & HTMLAnchorElement>}
        as={href ? 'a' : 'button'}
        href={href}
        variant="primary"
        size={!compactDefault && size === 'small' ? 'small' : undefined}
      >
        {children}
      </Button>
    </div>
  )
}) as BlankslatePrimaryActionComponent

type BlankslateSecondaryActionProps = React.PropsWithChildren<{
  /** Link to complete secondary action */
  href: string
}>

/** The ref targets the rendered anchor. */
const SecondaryAction = forwardRef<HTMLAnchorElement, BlankslateSecondaryActionProps>(function SecondaryAction(
  {children, href},
  ref,
) {
  return (
    <div className={clsx('Blankslate-Action', classes.Action)} data-component="Blankslate.SecondaryAction">
      <Link ref={ref} href={href}>
        {children}
      </Link>
    </div>
  )
})

export {Blankslate, Visual, Heading, Description, PrimaryAction, SecondaryAction}
export type {
  BlankslateProps,
  BlankslateVisualProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslatePrimaryActionProps,
  BlankslateSecondaryActionProps,
}
