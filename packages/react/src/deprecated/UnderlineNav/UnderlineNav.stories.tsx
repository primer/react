import preview from '../../../.storybook/preview'
import type {UnderlineNavProps} from './UnderlineNav'
import UnderlineNav from './UnderlineNav'

const meta = preview.meta({
  title: 'Deprecated/Components/UnderlineNav',
  component: UnderlineNav,
})

export const Default = meta.story(() => (
  <UnderlineNav aria-label="Main">
    <UnderlineNav.Link href="#home" selected>
      Home
    </UnderlineNav.Link>
    <UnderlineNav.Link href="#documentation">Documentation</UnderlineNav.Link>
    <UnderlineNav.Link href="#support">Support</UnderlineNav.Link>
  </UnderlineNav>
))

export const Playground = meta.story({
  render: (args: UnderlineNavProps) => (
    <UnderlineNav {...args}>
      <UnderlineNav.Link href="#home" selected>
        Home
      </UnderlineNav.Link>
      <UnderlineNav.Link href="#documentation">Documentation</UnderlineNav.Link>
      <UnderlineNav.Link href="#support">Support</UnderlineNav.Link>
    </UnderlineNav>
  ),
  args: {
    actions: undefined,
    align: 'right',
    full: false,
    label: 'Underline Nav Label',
  },
  argTypes: {
    actions: {
      controls: false,
      table: {
        disable: true,
      },
    },
    align: {
      type: 'string',
    },
    full: {
      controls: {
        type: 'boolean',
      },
    },
    label: {
      type: 'string',
    },
  },
})
