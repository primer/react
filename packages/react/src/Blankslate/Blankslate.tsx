import {clsx} from 'clsx'
import {Children, useMemo} from 'react'
import type React from 'react'
import {Button} from '../Button'
import {useFeatureFlag} from '../FeatureFlags'
import Link from '../Link'
import {Provider, useBlankslate} from './BlankslateContext'
import classes from './Blankslate.module.css'
import {isSlot} from '../utils/is-slot'
import type {FCWithSlotMarker} from '../utils/types'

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
          {groupButtonActions(children)}
        </div>
      </div>
    </Provider>
  )
}

function groupButtonActions(children: React.ReactNode) {
  const content: React.ReactNode[] = []
  let buttons: React.ReactNode[] = []

  const flushButtons = () => {
    if (buttons.length === 0) return

    content.push(
      <div key={`button-actions-${content.length}`} className={clsx(classes.Action, classes.ButtonActions)}>
        {buttons}
      </div>,
    )
    buttons = []
  }

  // Keep custom content and repeated actions in their original order.
  // eslint-disable-next-line @eslint-react/no-children-to-array -- Group adjacent action slots while preserving React's keys for nested arrays.
  for (const child of Children.toArray(children)) {
    if (isSlot(child, PrimaryAction) || isSlot(child, DefaultAction)) {
      buttons.push(child)
    } else {
      flushButtons()
      content.push(child)
    }
  }
  flushButtons()

  return content
}

type BlankslateVisualProps = React.HTMLAttributes<HTMLElement>

function Visual({children, className, ...rest}: BlankslateVisualProps) {
  return (
    <span {...rest} className={clsx('Blankslate-Visual', classes.Visual, className)} data-component="Blankslate.Visual">
      {children}
    </span>
  )
}

type BlankslateHeadingProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * The heading level to render
   *
   * @default 'h2'
   */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

function Heading({as: Component = 'h2', children, className, ...rest}: BlankslateHeadingProps) {
  return (
    <Component
      {...rest}
      className={clsx('Blankslate-Heading', classes.Heading, className)}
      data-component="Blankslate.Heading"
    >
      {children}
    </Component>
  )
}

type BlankslateDescriptionProps = React.HTMLAttributes<HTMLElement>

function Description({children, className, ...rest}: BlankslateDescriptionProps) {
  return (
    <p
      {...rest}
      className={clsx('Blankslate-Description', classes.Description, className)}
      data-component="Blankslate.Description"
    >
      {children}
    </p>
  )
}

type BlankslatePrimaryActionProps =
  | (React.PropsWithChildren<{
      href?: never
    }> &
      React.ComponentPropsWithoutRef<'button'>)
  | React.PropsWithChildren<{
      /** Destination for the action. If defined, will render as an anchor instead of a button. */
      href: string
    }>

type BlankslateDefaultActionProps = BlankslatePrimaryActionProps

function ButtonAction({
  children,
  href,
  variant,
  componentName,
  ...props
}: BlankslatePrimaryActionProps & {
  variant: 'primary' | 'default'
  componentName: string
}) {
  const {size, compactDefault} = useBlankslate()
  return (
    <div className={clsx('Blankslate-Action', classes.Action)} data-component={componentName}>
      <Button
        {...props}
        as={href ? 'a' : 'button'}
        href={href}
        variant={variant}
        size={!compactDefault && size === 'small' ? 'small' : undefined}
      >
        {children}
      </Button>
    </div>
  )
}

function PrimaryAction(props: BlankslatePrimaryActionProps) {
  return <ButtonAction {...props} variant="primary" componentName="Blankslate.PrimaryAction" />
}
PrimaryAction.__SLOT__ = Symbol('Blankslate.PrimaryAction')

const DefaultAction: FCWithSlotMarker<BlankslateDefaultActionProps> = props => {
  return <ButtonAction {...props} variant="default" componentName="Blankslate.DefaultAction" />
}
DefaultAction.displayName = 'Blankslate.DefaultAction'
DefaultAction.__SLOT__ = Symbol('Blankslate.DefaultAction')

type BlankslateLinkProps = React.PropsWithChildren<{
  /** Destination for the link */
  href: string
}>

function SecondaryAction({children, href}: BlankslateLinkProps) {
  return (
    <div className={clsx('Blankslate-Action', classes.Action)} data-component="Blankslate.SecondaryAction">
      <Link href={href}>{children}</Link>
    </div>
  )
}

/**
 * @deprecated Use BlankslateLinkProps instead.
 */
type BlankslateSecondaryActionProps = BlankslateLinkProps

export {Blankslate, Visual, Heading, Description, PrimaryAction, DefaultAction, SecondaryAction}
export type {
  BlankslateProps,
  BlankslateVisualProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
}
