import type {Meta, StoryFn} from '@storybook/react-vite'
import * as Dialog from './Dialog'

const meta: Meta<typeof Dialog> = {
  title: 'Base/Components/Dialog',
  subcomponents: {
    'Dialog.Trigger': Dialog.Trigger,
    'Dialog.Dialog': Dialog.Dialog,
    'Dialog.Close': Dialog.Close,
    'Dialog.Heading': Dialog.Heading,
    'Dialog.Content': Dialog.Content,
  },
  parameters: {
    controls: {
      expanded: true,
    },
  },
}

export default meta

export const Default = () => (
  <Dialog.Root>
    <Dialog.Trigger>Open dialog</Dialog.Trigger>
    <Dialog.Dialog>
      <Dialog.Heading>Base dialog</Dialog.Heading>
      <Dialog.Content>This dialog is opened and closed with declarative button commands.</Dialog.Content>
      <Dialog.Close>Close</Dialog.Close>
    </Dialog.Dialog>
  </Dialog.Root>
)

export const Playground: StoryFn<typeof Dialog.Root> = args => (
  <Dialog.Root {...args}>
    <Dialog.Trigger>Open dialog</Dialog.Trigger>
    <Dialog.Dialog>
      <Dialog.Heading>Base dialog</Dialog.Heading>
      <Dialog.Content>
        Set <code>nonmodal</code> to open the dialog without making it modal.
      </Dialog.Content>
      <Dialog.Close>Close</Dialog.Close>
    </Dialog.Dialog>
  </Dialog.Root>
)

Playground.args = {
  nonmodal: false,
}

Playground.argTypes = {
  nonmodal: {
    control: {
      type: 'boolean',
    },
  },
}
