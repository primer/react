import preview from '../../.storybook/preview'
import {TopicTag} from './TopicTag'
import {TopicTagGroup} from './TopicTagGroup'

const meta = preview.meta({
  title: 'Experimental/Components/TopicTag/Features',
  component: TopicTag,
})

export const AsButton = meta.story(() => <TopicTag as="button">react</TopicTag>)

export const AsGroup = meta.story(() => {
  const tags = [
    'react',
    'nodejs',
    'javascript',
    'd3',
    'teachers',
    'community',
    'education',
    'programming',
    'curriculum',
    'math',
  ]

  return (
    <TopicTagGroup>
      {tags.map(tag => (
        <TopicTag key={tag} href={`/topics/${tag}`}>
          {tag}
        </TopicTag>
      ))}
    </TopicTagGroup>
  )
})
