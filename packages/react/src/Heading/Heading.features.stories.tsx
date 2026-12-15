import preview from '../../.storybook/preview'
import Heading from './Heading'

const meta = preview.meta({
  title: 'Components/Heading/Features',
})

export const Small = meta.story(() => <Heading variant="small">Small heading</Heading>)

export const Medium = meta.story(() => <Heading variant="medium">Medium heading</Heading>)

export const Large = meta.story(() => <Heading variant="large">Large heading</Heading>)
