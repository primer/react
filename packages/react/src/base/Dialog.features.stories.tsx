import type {Meta} from '@storybook/react-vite'
import {Close, Content, Dialog, Heading, Root, Trigger} from './Dialog'

export default {
  title: 'Base/Components/Dialog/Features',
} as Meta

export const FocusOnHeading = () => (
  <Root>
    <Trigger>Open dialog</Trigger>
    <Dialog>
      <Heading autoFocus>Focus on heading</Heading>
      <Content>When this dialog opens, focus is placed on the heading instead of the close button.</Content>
      <Close>Close</Close>
    </Dialog>
  </Root>
)

export const Nonmodal = () => (
  <Root nonmodal>
    <Trigger>Open dialog</Trigger>
    <Dialog>
      <Heading>Non-modal dialog</Heading>
      <Content>This dialog opens as a non-modal, allowing interaction with the rest of the page while open.</Content>
      <Close>Close</Close>
    </Dialog>
  </Root>
)

export const CustomTrigger = () => {
  return (
    <Root>
      <Trigger render={<button type="button">Open dialog</button>} />
      <Dialog>
        <Heading>Custom trigger</Heading>
        <Content>This dialog opens from a custom button.</Content>
        <Close>Close</Close>
      </Dialog>
    </Root>
  )
}
