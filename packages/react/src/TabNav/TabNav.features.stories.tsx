import preview from '../../.storybook/preview'
import TabNav from './TabNav'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof TabNav>}>().meta({
  title: 'Deprecated/Components/TabNav/Features',
  component: TabNav,
  subcomponents: {
    'TabNav.Link': TabNav.Link,
  },
})

export const Selected = meta.story(() => (
  <TabNav aria-label="Main">
    <TabNav.Link href="#">Home</TabNav.Link>
    <TabNav.Link href="#" selected>
      Documentation
    </TabNav.Link>
    <TabNav.Link href="#">Support</TabNav.Link>
  </TabNav>
))
