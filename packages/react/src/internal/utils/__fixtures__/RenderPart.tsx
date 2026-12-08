'use client'

import type React from 'react'
import {getRenderElementProps, type PartRenderProp, useRenderPart} from '../renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>

export function RenderPartFixture({
  render,
  className,
}: {
  render: PartRenderProp<RenderProps, object>
  className?: string
}) {
  const renderProps = getRenderElementProps<React.ButtonHTMLAttributes<HTMLButtonElement>>(render)
  return useRenderPart({
    partName: 'TestPart',
    defaultElement: 'button',
    render,
    primerProps: {className: 'primer', ...{'data-render-class': renderProps?.className}},
    consumerProps: {className},
    state: {},
  })
}
