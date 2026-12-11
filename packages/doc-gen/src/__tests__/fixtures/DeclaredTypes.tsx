import type React from 'react'

export function Group({title}: {title: string}) {
  return <div>{title}</div>
}

type Variant = 'primary' | 'secondary'

const SPACING_MAP = {none: 0, condensed: 8, normal: 16}

interface DeclaredTypesProps {
  children?: React.ReactNode
  renderGroup?: typeof Group
  variant?: Variant
  hidden?: boolean | {narrow?: boolean; wide?: boolean}
  label?: React.AriaAttributes['aria-label']
  padding?: keyof typeof SPACING_MAP
  maxWidth?: React.CSSProperties['maxWidth']
  /**
   * Use `variant` instead
   * @deprecated
   */
  legacyVariant?: Variant
}

type ManyStatuses = Partial<
  Record<
    'status',
    | 'status-value-01'
    | 'status-value-02'
    | 'status-value-03'
    | 'status-value-04'
    | 'status-value-05'
    | 'status-value-06'
    | 'status-value-07'
    | 'status-value-08'
    | 'status-value-09'
    | 'status-value-10'
    | 'status-value-11'
    | 'status-value-12'
    | 'status-value-13'
    | 'status-value-14'
    | 'status-value-15'
    | 'status-value-16'
    | 'status-value-17'
    | 'status-value-18'
    | 'status-value-19'
    | 'status-value-20'
  >
>

type LinkOrButton = {as: 'a'; href: string; onCancel?: () => void} | {as: 'button'; href?: never; onCancel?: () => void}

function Root(props: DeclaredTypesProps & ManyStatuses & LinkOrButton) {
  return <div style={{padding: SPACING_MAP[props.padding ?? 'none']}}>{props.children}</div>
}

function Option(props: React.HTMLProps<HTMLOptionElement> & {value: string}) {
  return <option {...props} />
}

function Polymorphic<As extends React.ElementType = 'div'>(props: {as?: As}) {
  return <div>{String(props.as)}</div>
}

type ConditionalPolymorphicComponent<E, OwnProps> = (
  props: (E extends React.ElementType ? OwnProps : never) & {as?: E},
) => React.ReactElement | null

const ConditionalPolymorphic = (({label}: {label?: string}) => (
  <section>{label}</section>
)) as ConditionalPolymorphicComponent<'section', {label?: string}>

type HeadingLevel = 'h2' | 'h3'

const HeadingLike = (() => <h2>Heading</h2>) as ConditionalPolymorphicComponent<HeadingLevel, {as?: HeadingLevel}>

function Documented(
  props: {
    /** Closest to the component */
    disabled?: boolean
  } & {
    /** From a shared base type */
    disabled?: boolean
  },
) {
  return <div>{String(props.disabled)}</div>
}

function Overloaded<As extends React.ElementType>(props: {as: As; render?: never}): React.ReactElement
function Overloaded(props: {as?: never; render?: React.ReactElement}): React.ReactElement
function Overloaded(props: {as?: React.ElementType; render?: React.ReactElement}) {
  return <div>{props.render}</div>
}

function OptionalOverload(props: {label?: string; title: string}): React.ReactElement
function OptionalOverload(props: {label: string; title: string}): React.ReactElement
function OptionalOverload({label, title}: {label?: string; title: string}) {
  return <div>{label ?? title}</div>
}

function ExclusivePolymorphic<As extends React.ElementType = 'div'>(
  props: {as?: As; render?: never} | {as?: As & never; render: React.ReactElement},
) {
  return <div>{props.render}</div>
}

export const DeclaredTypes = Object.assign(Root, {
  Option,
  Polymorphic,
  ConditionalPolymorphic,
  HeadingLike,
  Documented,
  Overloaded,
  OptionalOverload,
  ExclusivePolymorphic,
})
