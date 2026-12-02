import type React from 'react'

export function Group({title}: {title: string}) {
  return <div>{title}</div>
}

type Variant = 'primary' | 'secondary'

interface DeclaredTypesProps {
  children?: React.ReactNode
  renderGroup?: typeof Group
  variant?: Variant
  hidden?: boolean | {narrow?: boolean; wide?: boolean}
  label?: React.AriaAttributes['aria-label']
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

type LinkOrButton = {as: 'a'; href: string} | {as: 'button'; href?: never}

function Root(props: DeclaredTypesProps & ManyStatuses & LinkOrButton) {
  return <div>{props.children}</div>
}

function Option(props: React.HTMLProps<HTMLOptionElement> & {value: string}) {
  return <option {...props} />
}

export const DeclaredTypes = Object.assign(Root, {Option})
