import {clsx} from 'clsx'
import type React from 'react'
import classes from './IssueLabel.module.css'
import {readableColor} from 'color2k'

type Hex = `#${string}`

type LabelColorVariant =
  | 'auburn'
  | 'blue'
  | 'brown'
  | 'coral'
  | 'cyan'
  | 'gray'
  | 'green'
  | 'indigo'
  | 'lemon'
  | 'lime'
  | 'olive'
  | 'orange'
  | 'pine'
  | 'pink'
  | 'plum'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow'

type BaseProps = {
  /** Class name for custom styling */
  className?: string
  /** The hex code for a custom background color */
  fillColor?: Hex
  /**
   * Color variant for the background and text color
   * @default 'gray'
   */
  variant?: LabelColorVariant
}

type ButtonProps = React.ComponentPropsWithoutRef<'button'> &
  BaseProps & {
    as?: never
    /** Renders the label as a `button` and calls this function when clicked. */
    onClick: React.MouseEventHandler<HTMLButtonElement>
  }

type LinkProps = React.ComponentPropsWithoutRef<'a'> &
  BaseProps & {
    as?: never
    /** Renders the label as a link to this URL. */
    href: string
  }

type SpanProps = Omit<React.ComponentPropsWithoutRef<'span'>, 'onClick'> &
  BaseProps & {
    as?: never
    onClick?: never
    href?: never
  }

type IssueLabelAsProps<As extends React.ElementType> = {
  /** The HTML element or React component to render as the root element */
  as: As
} & BaseProps &
  Omit<React.ComponentPropsWithoutRef<As>, keyof BaseProps>

type IssueLabelProps<As extends React.ElementType> = SpanProps | LinkProps | ButtonProps | IssueLabelAsProps<As>

function IssueLabel(props: SpanProps): React.ReactNode
function IssueLabel(props: LinkProps): React.ReactNode
function IssueLabel(props: ButtonProps): React.ReactNode
function IssueLabel<As extends React.ElementType>(props: IssueLabelAsProps<As>): React.ReactNode
function IssueLabel<As extends React.ElementType>({
  children,
  className,
  fillColor,
  style,
  variant = 'gray',
  ...props
}: IssueLabelProps<As>): React.ReactNode {
  const sharedProps = {
    className: clsx(className, classes.IssueLabel),
    'data-variant': fillColor ? undefined : variant,
    style: fillColor
      ? {
          ...style,
          backgroundColor: fillColor,
          color: readableColor(fillColor),
        }
      : style,
  }

  if ('as' in props && props.as) {
    const {as: BaseComponent, ...rest} = props
    return (
      <BaseComponent {...rest} {...sharedProps}>
        {children}
      </BaseComponent>
    )
  }

  if ('href' in props) {
    return (
      <a {...props} {...sharedProps}>
        {children}
      </a>
    )
  }

  if ('onClick' in props) {
    return (
      <button type="button" {...props} {...sharedProps}>
        {children}
      </button>
    )
  }

  return (
    <span {...props} {...sharedProps}>
      {children}
    </span>
  )
}

export {IssueLabel}
export type {IssueLabelProps, Hex}
