import preview from '../../.storybook/preview'
import {InlineMessage} from '../InlineMessage'

const meta = preview.meta({
  title: 'Experimental/Components/InlineMessage/Features',
  component: InlineMessage,
})

export const Critical = meta.story(() => {
  return <InlineMessage variant="critical">An example inline message</InlineMessage>
})

export const Success = meta.story(() => {
  return <InlineMessage variant="success">An example inline message</InlineMessage>
})

export const Unavailable = meta.story(() => {
  return <InlineMessage variant="unavailable">An example inline message</InlineMessage>
})

export const Warning = meta.story(() => {
  return <InlineMessage variant="warning">An example inline message</InlineMessage>
})

export const Multiline = meta.story(() => {
  return (
    <div
      style={{
        maxWidth: '30ch',
      }}
    >
      <InlineMessage variant="success">An example inline message that spans multiple lines</InlineMessage>
    </div>
  )
})
