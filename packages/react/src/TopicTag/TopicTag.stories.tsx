import preview from '../../.storybook/preview'
import {TopicTag} from './TopicTag'

const meta = preview.meta({
  title: 'Experimental/Components/TopicTag',
  component: TopicTag,
})

export const Default = meta.story(() => <TopicTag>react</TopicTag>)

export const Playground = meta.story({
  render: args => <TopicTag {...args}>react</TopicTag>,
})
