import preview from '../../.storybook/preview'
import {VisuallyHidden} from './VisuallyHidden'

const meta = preview.meta({
  title: 'Components/VisuallyHidden/Dev',
  component: VisuallyHidden,
})

export const Default = meta.story(() => (
  <div>
    <span>Visible Text</span>
    <VisuallyHidden>Visually Hidden Text</VisuallyHidden>
  </div>
))
