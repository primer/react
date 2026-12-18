import preview from '../../.storybook/preview'
import {AriaAlert} from './AriaAlert'
import {VisuallyHidden} from '../VisuallyHidden'

const meta = preview.meta({
  title: 'Components/AriaAlert/Features',
  component: AriaAlert,
})

export const VisuallyHiddenStory = meta.story({
  name: 'VisuallyHidden',
  render: () => {
    return (
      <>
        <p>This is an example</p>
        <VisuallyHidden>
          <AriaAlert>A visually hidden message</AriaAlert>
        </VisuallyHidden>
      </>
    )
  },
})
