'use client'

import type React from 'react'
import {type PartRenderProp, usePart} from '../renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>

export function RenderPartFixture({
  render,
  className,
}: {
  render: PartRenderProp<RenderProps, object>
  className?: string
}) {
  const part = usePart<RenderProps & {'data-render-class'?: string}, object>('TestPart', {
    defaultElement: 'button',
    render,
    props: {className},
  })
  return (
    <part.Component
      {...part.getProps(
        incoming => ({
          className: 'primer',
          'data-render-class': incoming.className,
        }),
        {},
      )}
    />
  )
}
