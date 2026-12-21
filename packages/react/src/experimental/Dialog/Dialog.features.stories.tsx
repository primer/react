import preview from '../../../.storybook/preview'
import React, {Suspense, useState} from 'react'
import {action} from 'storybook/actions'
import {expect} from 'storybook/test'
import {GearIcon} from '@primer/octicons-react'
import {Button, IconButton} from '../../Button'
import FormControl from '../../FormControl'
import Link from '../../Link'
import TextInput from '../../TextInput'
import {Tooltip} from '../../TooltipV2'
import {Dialog} from '.'

const meta = preview.meta({
  title: 'Experimental/Components/Dialog/Features',
  component: Dialog.Root,
})

export const FormAcrossBodyAndFooter = meta.story({
  render: function Render() {
    const [pending, setPending] = useState(false)
    return (
      <Dialog.Root onOpenChange={action('onOpenChange')}>
        <Dialog.Trigger render={<Button>Rename session</Button>} />
        <Dialog.Popup width="medium">
          <form
            onSubmit={event => {
              event.preventDefault()
              action('submit')()
              setPending(true)
            }}
          >
            <Dialog.Header>
              <Dialog.Title>Rename session</Dialog.Title>
              <Dialog.Description>Collaborators see the new name.</Dialog.Description>
              <Dialog.Close aria-disabled={pending} onClick={action('close telemetry')} />
            </Dialog.Header>
            <Dialog.Body>
              <FormControl>
                <FormControl.Label>Name</FormControl.Label>
                <TextInput block defaultValue="Dialog parts" readOnly={pending} />
              </FormControl>
            </Dialog.Body>
            <Dialog.Footer>
              <Link href="#naming">Naming guidelines</Link>
              <Dialog.Actions>
                <Dialog.Close aria-disabled={pending} render={<Button>Cancel</Button>} />
                <Button type="submit" variant="primary" loading={pending}>
                  Update
                </Button>
              </Dialog.Actions>
            </Dialog.Footer>
          </form>
        </Dialog.Popup>
      </Dialog.Root>
    )
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Rename session'}))
    const dialog = await canvas.findByRole('dialog', {}, {container: document.body})
    await expect(dialog).toHaveAccessibleName('Rename session')
    await expect(dialog).toHaveAccessibleDescription('Collaborators see the new name.')
  },
})

let settingsReady = false
const settingsRequest = (async () => {
  await new Promise<void>(resolve => setTimeout(resolve, 1500))
  settingsReady = true
})()

function Settings() {
  if (!settingsReady) throw settingsRequest
  return <Dialog.Body>Settings loaded after the dialog opened.</Dialog.Body>
}

export const SuspendedContent = meta.story({
  render: () => (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>Open settings</Button>} />
      <Dialog.Popup>
        <Dialog.Header>
          <Dialog.Title>Settings</Dialog.Title>
          <Dialog.Close />
        </Dialog.Header>
        <Suspense fallback={<Dialog.Body>Loading settings…</Dialog.Body>}>
          <Settings />
        </Suspense>
      </Dialog.Popup>
    </Dialog.Root>
  ),
})

export const TooltipOnTrigger = meta.story({
  render: () => (
    <Dialog.Root>
      <Tooltip.Root>
        <Tooltip.Trigger render={<Dialog.Trigger render={<IconButton icon={GearIcon} aria-label="Settings" />} />} />
        <Tooltip.Popup>Repository settings</Tooltip.Popup>
      </Tooltip.Root>
      <Dialog.Popup>
        <Dialog.Header>
          <Dialog.Title>Settings</Dialog.Title>
          <Dialog.Close />
        </Dialog.Header>
        <Dialog.Body>One button shows the tooltip and opens the dialog.</Dialog.Body>
      </Dialog.Popup>
    </Dialog.Root>
  ),
})
