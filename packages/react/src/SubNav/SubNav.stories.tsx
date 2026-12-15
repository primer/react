import preview from '../../.storybook/preview'
import SubNav from './SubNav'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof SubNav>}>().meta({
  title: 'Components/SubNav',
  component: SubNav,
  subcomponents: {
    'SubNav.Link': SubNav.Link,
  },
})

export const Playground = meta.story({
  render: args => (
    <SubNav {...args}>
      <SubNav.Links>
        <SubNav.Link href="#home" selected>
          Home
        </SubNav.Link>
        <SubNav.Link href="#documentation">Documentation</SubNav.Link>
        <SubNav.Link href="#support">Support</SubNav.Link>
      </SubNav.Links>
    </SubNav>
  ),
  args: {
    'aria-label': 'Main',
  },
  argTypes: {
    'aria-label': {
      type: 'string',
    },
  },
})

export const Default = meta.story(() => (
  <SubNav aria-label="Main">
    <SubNav.Links>
      <SubNav.Link href="#home" selected>
        Home
      </SubNav.Link>
      <SubNav.Link href="#documentation">Documentation</SubNav.Link>
      <SubNav.Link href="#support">Support</SubNav.Link>
    </SubNav.Links>
  </SubNav>
))
