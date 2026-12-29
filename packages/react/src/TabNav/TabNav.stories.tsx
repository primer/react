import preview from '../../.storybook/preview'
import TabNav from './TabNav'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof TabNav>}>().meta({
  title: 'Deprecated/Components/TabNav',
  component: TabNav,
  subcomponents: {
    'TabNav.Link': TabNav.Link,
  },
})

export const Playground = meta.story({
  render: args => (
    <TabNav {...args}>
      <TabNav.Link href="#" selected>
        Home
      </TabNav.Link>
      <TabNav.Link href="#">Documentation</TabNav.Link>
      <TabNav.Link href="#">Support</TabNav.Link>
    </TabNav>
  ),
  args: {
    'aria-label': 'Navigation',
  },
  argTypes: {
    'aria-label': {
      type: 'string',
    },
  },
})

export const Default = meta.story(() => (
  <TabNav aria-label="Main">
    <TabNav.Link href="#" selected>
      Home
    </TabNav.Link>
    <TabNav.Link href="#">Documentation</TabNav.Link>
    <TabNav.Link href="#">Support</TabNav.Link>
  </TabNav>
))
