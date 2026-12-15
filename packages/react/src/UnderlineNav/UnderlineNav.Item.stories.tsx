import preview from '../../.storybook/preview'
import {UnderlineNav} from './index'
import {UnderlineNavItem} from './UnderlineNavItem'
import {CodeIcon, GitPullRequestIcon, PeopleIcon} from '@primer/octicons-react'
import {OcticonArgType} from '../utils/story-helpers'

const meta = preview.meta({
  title: 'Components/UnderlineNav/UnderlineNav.Item',
  component: UnderlineNavItem,
  decorators: [
    Story => {
      return (
        <UnderlineNav aria-label="Repository">
          <Story />
        </UnderlineNav>
      )
    },
  ],
  parameters: {
    controls: {
      expanded: true,
      exclude: ['as'],
    },
  },
  args: {
    children: 'Code',
    counter: '12K',
    icon: PeopleIcon,
  },
  argTypes: {
    children: {
      type: 'string',
    },
    counter: {
      type: 'string',
    },
    icon: OcticonArgType([CodeIcon, GitPullRequestIcon, PeopleIcon]),
  },
})

export const Playground = meta.story({
  render: args => {
    return (
      <UnderlineNavItem aria-current="page" {...args}>
        {args.children}
      </UnderlineNavItem>
    )
  },
})
