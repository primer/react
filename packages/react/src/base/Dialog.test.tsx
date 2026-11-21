import {render} from '@testing-library/react'
import {createRef} from 'react'
import {expect, it} from 'vitest'
import {page} from 'vitest/browser'
import {Dialog, Heading, Root, Trigger} from './Dialog'

it('opens the dialog from a custom trigger and forwards its ref', async () => {
  const triggerRef = createRef<HTMLButtonElement>()

  render(
    <Root>
      <Trigger ref={triggerRef} render={<button type="button">Open dialog</button>} />
      <Dialog>
        <Heading>Example dialog</Heading>
      </Dialog>
    </Root>,
  )

  const trigger = page.getByRole('button', {name: 'Open dialog', exact: true})
  expect(triggerRef.current).toBe(trigger.element())
  await trigger.click()
  await expect.element(page.getByRole('dialog', {name: 'Example dialog', exact: true})).toBeVisible()
})
