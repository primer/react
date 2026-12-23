import preview from '../../../.storybook/preview'
import React, {useState} from 'react'
import {action} from 'storybook/actions'
import {expect, screen} from 'storybook/test'
import {ArrowLeftIcon, InfoIcon} from '@primer/octicons-react'
import {Button, IconButton} from '../../Button'
import Link from '../../Link'
import {Dialog} from '.'

const meta = preview.meta({
  title: 'Experimental/Components/Dialog',
  component: Dialog,
})

export const Default = meta.story({
  render: function Render() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Show dialog</Button>
        {open ? (
          <Dialog
            title="Delete branch"
            subtitle="This can't be undone."
            onClose={reason => {
              action('onClose')(reason)
              setOpen(false)
            }}
            footerButtons={[
              {buttonType: 'default', content: 'Cancel', onClick: () => setOpen(false)},
              {buttonType: 'danger', content: 'Delete', onClick: action('Delete')},
            ]}
          >
            The branch and its commits are removed from this repository.
          </Dialog>
        ) : null}
      </>
    )
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Show dialog'}))
  },
})

export const DefaultWithParts = meta.story({
  name: 'Default (With Parts)',
  render: () => (
    <Dialog.Root onOpenChange={action('onOpenChange')}>
      <Dialog.Trigger render={<Button>Show dialog</Button>} />
      <Dialog.Popup>
        <Dialog.Header>
          <Dialog.ContextArea>primer/react</Dialog.ContextArea>
          <Dialog.LeadingAction>
            <IconButton icon={ArrowLeftIcon} aria-label="Back" variant="invisible" onClick={action('Back')} />
          </Dialog.LeadingAction>
          <Dialog.Title>Delete branch</Dialog.Title>
          <Dialog.Description>This can&apos;t be undone.</Dialog.Description>
          <Dialog.Actions>
            <IconButton icon={InfoIcon} aria-label="About branches" variant="invisible" onClick={action('About')} />
          </Dialog.Actions>
          <Dialog.Close />
          <Dialog.Navigation as="nav" aria-label="Branch">
            <Link href="#commits">Commits</Link> · <Link href="#pull-requests">Pull requests</Link>
          </Dialog.Navigation>
        </Dialog.Header>
        <Dialog.Body>The branch and its commits are removed from this repository.</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Actions>
            <Dialog.Close render={<Button>Cancel</Button>} />
            <Button variant="danger" onClick={action('Delete')}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  ),
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Show dialog'}))
    await expect(await screen.findByRole('dialog', {name: 'Delete branch'})).toBeInTheDocument()
  },
})
