import preview from '../../.storybook/preview'
import {useCallback, useRef, useState} from 'react'
import type {ComponentProps} from 'react'
import {Button} from '../Button'
import {ConfirmationDialog} from './ConfirmationDialog'

interface PlaygroundProps {
  open: boolean
  onClose: ComponentProps<typeof ConfirmationDialog>['onClose']
  title: ComponentProps<typeof ConfirmationDialog>['title']
  confirmButtonContent?: ComponentProps<typeof ConfirmationDialog>['confirmButtonContent']
  cancelButtonContent?: ComponentProps<typeof ConfirmationDialog>['cancelButtonContent']
}

const meta = preview.type<{args: PlaygroundProps}>().meta({
  title: 'Components/ConfirmationDialog',
  component: ConfirmationDialog,
})

export const Default = meta.story(() => {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const onDialogClose = useCallback(() => setIsOpen(false), [])

  return (
    <>
      <Button ref={buttonRef} onClick={() => setIsOpen(!isOpen)}>
        Show dialog
      </Button>
      {isOpen && (
        <ConfirmationDialog
          title="Delete universe?"
          onClose={onDialogClose}
          confirmButtonContent="Delete it!"
          confirmButtonType="danger"
        >
          Deleting the universe could have disastrous effects, including but not limited to destroying all life on
          Earth.
        </ConfirmationDialog>
      )}
    </>
  )
})

export const Playground = meta.type<{args: PlaygroundProps}>().story({
  render: ({open, onClose: _onClose, title, ...args}: PlaygroundProps) => {
    const [isOpen, setIsOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const onDialogClose = useCallback(() => setIsOpen(false), [])

    return (
      <>
        <Button ref={buttonRef} onClick={() => setIsOpen(!isOpen)}>
          Show dialog
        </Button>
        {(isOpen || open) && (
          <ConfirmationDialog
            title={title}
            onClose={onDialogClose}
            confirmButtonContent="Delete it!"
            confirmButtonType="danger"
            {...args}
          >
            Deleting the universe could have disastrous effects, including but not limited to destroying all life on
            Earth.
          </ConfirmationDialog>
        )}
      </>
    )
  },
  args: {
    open: false,
    onClose: () => {},
    title: 'Delete universe?',
  },
  argTypes: {
    open: {
      control: {
        type: 'boolean',
      },
    },
    title: {
      control: {
        type: 'text',
      },
    },
    cancelButtonContent: {
      control: {
        type: 'text',
      },
    },
    confirmButtonContent: {
      control: {
        type: 'text',
      },
    },
  },
})
