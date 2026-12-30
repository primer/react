import {createRef} from 'react'
import Pagination from '../Pagination'

export function shouldAcceptCallWithNoProps() {
  return <Pagination currentPage={1} pageCount={2} />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <Pagination currentPage={1} pageCount={2} backgroundColor="palegoldenrod" />
}

export function shouldTypePolymorphicParts() {
  const ref = createRef<HTMLButtonElement>()
  return (
    <Pagination.Root pageCount={2}>
      <Pagination.Next as="button" ref={ref} onClick={event => event.currentTarget.focus()} />
      {/* @ts-expect-error href belongs to anchors */}
      <Pagination.Page page={2} as="button" href="?page=2" />
      {/* @ts-expect-error as and render cannot be used together */}
      <Pagination.Ellipsis as="i" render={<span />} />
    </Pagination.Root>
  )
}
