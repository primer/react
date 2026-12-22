import preview from '../../../.storybook/preview'
import React, {useState} from 'react'
import {action} from 'storybook/actions'
import {Button} from '../../Button'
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
          <Dialog.Title>Delete branch</Dialog.Title>
          <Dialog.Description>This can&apos;t be undone.</Dialog.Description>
          <Dialog.Close />
        </Dialog.Header>
        <Dialog.Body>The branch and its commits are removed from this repository.</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close render={<Button>Cancel</Button>} />
          <Button variant="danger" onClick={action('Delete')}>
            Delete
          </Button>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  ),
})
