'use client'

import type React from 'react'
import {clsx} from 'clsx'
import {RenderPart} from '../../components/RenderPart'
import type {PartRenderProp} from '../renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>

export function RenderPartFixture({
  render,
  className,
}: {
  render: PartRenderProp<RenderProps, undefined>
  className?: string
}) {
  return (
    <RenderPart
      partOptions={{name: 'TestPart', defaultElement: 'button', render}}
      className={clsx('primer', className)}
    />
  )
}
