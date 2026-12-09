import React from 'react'
import {expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {renderServer} from 'vitest-plugin-rsc/testing-library'
import {RenderPartFixture} from './__fixtures__/RenderPart'

function ServerButton() {
  return (
    <button className="target" type="button">
      Continue
    </button>
  )
}

const LazyServerButton = React.lazy(() => Promise.resolve({default: ServerButton}))

it('merges props onto a render element passed from a Server Component', async () => {
  await renderServer(<RenderPartFixture className="consumer" render={<ServerButton />} />)

  const button = page.getByRole('button', {name: 'Continue'})
  await expect.element(button).toHaveClass('primer', 'consumer', 'target')
  await expect.element(button).toHaveAttribute('data-component', 'TestPart')
  await expect.element(button).toHaveAttribute('data-render-class', 'consumer target')
})

it('merges props onto a deferred render element passed from a Server Component', async () => {
  await renderServer(<RenderPartFixture className="consumer" render={<LazyServerButton />} />)

  const button = page.getByRole('button', {name: 'Continue'})
  await expect.element(button).toHaveClass('primer', 'consumer', 'target')
  await expect.element(button).toHaveAttribute('data-component', 'TestPart')
  await expect.element(button).toHaveAttribute('data-render-class', 'consumer target')
})
