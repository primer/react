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
import {
  DialogActions,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from '.'

const meta = preview.meta({
  title: 'Experimental/Components/Dialog/Features',
  component: DialogRoot,
})

export const FormAcrossBodyAndFooter = meta.story({
  render: function Render() {
    const [pending, setPending] = useState(false)
    return (
      <DialogRoot onOpenChange={action('onOpenChange')}>
        <DialogTrigger render={<Button>Rename session</Button>} />
        <DialogPopup width="medium">
          <form
            onSubmit={event => {
              event.preventDefault()
              action('submit')()
              setPending(true)
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename session</DialogTitle>
              <DialogDescription>Collaborators see the new name.</DialogDescription>
              <DialogClose aria-disabled={pending} onClick={action('close telemetry')} />
            </DialogHeader>
            <DialogBody>
              <FormControl>
                <FormControl.Label>Name</FormControl.Label>
                <TextInput block defaultValue="Dialog parts" readOnly={pending} />
              </FormControl>
            </DialogBody>
            <DialogFooter>
              <Link href="#naming">Naming guidelines</Link>
              <DialogActions>
                <DialogClose aria-disabled={pending} render={<Button>Cancel</Button>} />
                <Button type="submit" variant="primary" loading={pending}>
                  Update
                </Button>
              </DialogActions>
            </DialogFooter>
          </form>
        </DialogPopup>
      </DialogRoot>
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
  return <DialogBody>Settings loaded after the dialog opened.</DialogBody>
}

export const SuspendedContent = meta.story({
  render: () => (
    <DialogRoot>
      <DialogTrigger render={<Button>Open settings</Button>} />
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogClose />
        </DialogHeader>
        <Suspense fallback={<DialogBody>Loading settings…</DialogBody>}>
          <Settings />
        </Suspense>
      </DialogPopup>
    </DialogRoot>
  ),
})

export const TooltipOnTrigger = meta.story({
  render: () => (
    <DialogRoot>
      <Tooltip.Root>
        <Tooltip.Trigger render={<DialogTrigger render={<IconButton icon={GearIcon} aria-label="Settings" />} />} />
        <Tooltip.Popup>Repository settings</Tooltip.Popup>
      </Tooltip.Root>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogClose />
        </DialogHeader>
        <DialogBody>One button shows the tooltip and opens the dialog.</DialogBody>
      </DialogPopup>
    </DialogRoot>
  ),
})
