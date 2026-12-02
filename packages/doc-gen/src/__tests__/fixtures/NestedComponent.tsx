import React from 'react'

function SubComponent({
  foo,
}: {
  /**
   * Text for the sub component
   *
   * @default "hello"
   */
  foo: string
}) {
  return <div>{foo}</div>
}

function SubComponent2({baz}: {baz: number}) {
  return <div>{baz}</div>
}

function RootComponent({bar}: {bar: string}) {
  return <div>{bar}</div>
}

export const NestedComponent = Object.assign(RootComponent, {
  SubComponent,
  SubComponent2,
})
