import {clsx} from 'clsx'
import type React from 'react'
import {forwardRef} from 'react'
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

type IssueLabelComponent = {
  (props: SpanProps & React.RefAttributes<HTMLSpanElement>): React.ReactNode
  (props: LinkProps & React.RefAttributes<HTMLAnchorElement>): React.ReactNode
  (props: ButtonProps & React.RefAttributes<HTMLButtonElement>): React.ReactNode
  <As extends React.ElementType>(
    props: IssueLabelAsProps<As> & React.RefAttributes<React.ComponentRef<As>>,
  ): React.ReactNode
}

/** The ref targets the rendered `span`, `a`, `button` or `as` element. */
const IssueLabel = forwardRef(function IssueLabel<As extends React.ElementType>(
  {children, className, fillColor, style, variant = 'gray', ...props}: IssueLabelProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref: React.ForwardedRef<any>,
): React.ReactNode {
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
      <BaseComponent {...rest} {...sharedProps} ref={ref}>
        {children}
      </BaseComponent>
    )
  }

  if ('href' in props) {
    return (
      <a {...props} {...sharedProps} ref={ref}>
        {children}
      </a>
    )
  }

  if ('onClick' in props) {
    return (
      <button type="button" {...props} {...sharedProps} ref={ref}>
        {children}
      </button>
    )
  }

  return (
    <span {...props} {...sharedProps} ref={ref}>
      {children}
    </span>
  )
}) as IssueLabelComponent

export {IssueLabel}
export type {IssueLabelProps, Hex}
