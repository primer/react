import {createRef} from 'react'
import Details from '..'

export function shouldAcceptCallWithNoProps() {
  return <Details />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <Details backgroundColor="thistle" />
}

export function shouldAcceptSummaryRefs() {
  return (
    <Details>
      <Details.Summary ref={createRef<HTMLElement>()}>summary</Details.Summary>
      <Details.Summary as="div" ref={createRef<HTMLDivElement>()}>
        summary
      </Details.Summary>
      {/* @ts-expect-error ref must be an HTMLElement ref */}
      <Details.Summary ref={createRef<SVGSVGElement>()}>summary</Details.Summary>
      {/* @ts-expect-error ref must be an HTMLDivElement ref */}
      <Details.Summary as="div" ref={createRef<SVGSVGElement>()}>
        summary
      </Details.Summary>
    </Details>
  )
}
