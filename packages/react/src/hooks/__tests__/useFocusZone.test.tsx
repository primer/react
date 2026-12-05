import {act, render} from '@testing-library/react'
import {expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {useRef} from 'react'
import {useFocusZone, FocusKeys} from '../useFocusZone'

it('keeps an active zone across unrelated rerenders and reconnects changed containers', async () => {
  function Example({version}: {version: number}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusZone({
      containerRef,
      bindKeys: FocusKeys.ArrowHorizontal,
    })
    return (
      <div key={version} ref={containerRef}>
        <button type="button">First</button>
        <button type="button">Second</button>
      </div>
    )
  }

  const {rerender, unmount} = render(<Example version={0} />)
  const first = page.getByRole('button', {name: 'First'})
  const second = page.getByRole('button', {name: 'Second'})
  act(() => {
    first.element().focus()
  })
  await userEvent.keyboard('{ArrowRight}')
  expect(second.element()).toHaveFocus()

  rerender(<Example version={0} />)
  expect(second.element()).toHaveFocus()
  await userEvent.keyboard('{ArrowLeft}')
  expect(first.element()).toHaveFocus()

  rerender(<Example version={1} />)
  act(() => {
    first.element().focus()
  })
  await userEvent.keyboard('{ArrowRight}')
  expect(second.element()).toHaveFocus()
  unmount()
})
