import {createRef} from 'react'
import Popover from '../Popover'

export function shouldAcceptCallWithNoProps() {
  return <Popover />
}

export function shouldNotAcceptSystemProps() {
  return (
    <>
      {/* @ts-expect-error system props should not be accepted */}
      <Popover backgroundColor="palegreen" />
      {/* @ts-expect-error system props should not be accepted */}
      <Popover.Content backgroundColor="paleturquoise" />
    </>
  )
}

export function contentAcceptsDivRef() {
  return <Popover.Content ref={createRef<HTMLDivElement>()} />
}

export function contentRejectsOtherElementRef() {
  // @ts-expect-error ref must be an HTMLDivElement ref
  return <Popover.Content ref={createRef<HTMLSpanElement>()} />
}
