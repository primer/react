import preview from '../../.storybook/preview'
import {InlineMessage} from '.'

const meta = preview.meta({
  title: 'Experimental/Components/InlineMessage/Dev',
  component: InlineMessage,
})

// Previous Styled version of the component didn't accept an sx prop so no need to test if that works.
export const DevDefault = meta.story(() => {
  return <InlineMessage variant="unavailable">An example inline message</InlineMessage>
})
