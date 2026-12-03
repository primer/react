import React from 'react'

type PolymorphicForwardRefComponent<As, Props> = React.ForwardRefExoticComponent<Props & {as?: As}>

function Root({title}: {title: string}) {
  return <div>{title}</div>
}

const Polymorphic = React.forwardRef<HTMLAnchorElement, {label: string}>(({label}, ref) => (
  <a ref={ref} href="#fixture">
    {label}
  </a>
)) as PolymorphicForwardRefComponent<'a', {label: string}>

function HTMLAttributesPart(props: {extra?: boolean} & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />
}

function ElementPropsPart(props: Omit<React.ComponentPropsWithoutRef<'section'>, 'title'>) {
  return <section {...props} />
}

interface ExtendedProps extends React.ComponentPropsWithoutRef<'div'> {
  extra?: boolean
}

function ExtendedPart(props: ExtendedProps) {
  return <div {...props} />
}

function PickedPart(props: Pick<React.HTMLAttributes<HTMLDivElement>, 'id'>) {
  return <div {...props} />
}

export const Passthrough = Object.assign(Root, {
  Polymorphic,
  HTMLAttributesPart,
  ElementPropsPart,
  ExtendedPart,
  PickedPart,
})
