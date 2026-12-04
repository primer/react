import preview from '../../.storybook/preview'
import {UnderlineNav} from './index'
import {UnderlineNavItem} from './UnderlineNavItem'

const excludedControlKeys = ['as', 'align', 'afterSelect']

const meta = preview.meta({
  title: 'Components/UnderlineNav',
  component: UnderlineNav,
  parameters: {
    controls: {
      expanded: true,
      // size and others were developed in the first design iteration but then they are abandoned.
      // Still keeping them on the source code for future reference but they are not exposed as props.
      exclude: excludedControlKeys,
    },
  },
  argTypes: {
    children: {
      control: false,
    },
    'aria-label': {
      type: {
        name: 'string',
      },
    },
    loadingCounters: {
      control: {
        type: 'boolean',
      },
    },
    variant: {
      control: 'radio',
      options: ['inset', 'flush'],
    },
  },
  args: {
    children: null,
    'aria-label': 'Repository',
    loadingCounters: false,
    variant: 'inset',
  },
})

export const Default = meta.story(() => {
  const children = ['Code', 'Pull requests', 'Actions', 'Projects', 'Wiki']
  return (
    <UnderlineNav aria-label="Repository">
      {children.map((child: string, index: number) => (
        <UnderlineNavItem key={index} href="#" aria-current={index === 0 ? 'page' : undefined}>
          {child}
        </UnderlineNavItem>
      ))}
    </UnderlineNav>
  )
})

export const Playground = meta.story({
  args: {
    children: null,
  },
  render: args => {
    const children = ['Code', 'Pull requests', 'Actions', 'Projects', 'Wiki']
    return (
      <UnderlineNav {...args}>
        {children.map((child: string, index: number) => (
          <UnderlineNavItem key={index} href="#" aria-current={index === 0 ? 'page' : undefined}>
            {child}
          </UnderlineNavItem>
        ))}
      </UnderlineNav>
    )
  },
})
