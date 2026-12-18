import {createRef} from 'react'
import LabelGroup from '../LabelGroup'

export function shouldAcceptCallWithNoProps() {
  return <LabelGroup />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <LabelGroup backgroundColor="khaki" />
}

export function shouldAcceptElementRef() {
  return (
    <>
      <LabelGroup ref={createRef<HTMLElement>()} />
      {/* @ts-expect-error ref must be an HTMLElement ref */}
      <LabelGroup ref={createRef<SVGSVGElement>()} />
    </>
  )
}
