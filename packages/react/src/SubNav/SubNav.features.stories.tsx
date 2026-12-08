import preview from '../../.storybook/preview'
import SubNav from './SubNav'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof SubNav>}>().meta({
  title: 'Components/SubNav/Features',
  component: SubNav,
  subcomponents: {
    'SubNav.Link': SubNav.Link,
  },
})

export const Selected = meta.story(() => (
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

export const AlignRight = meta.story(() => (
  <SubNav aria-label="Main" align="right">
    <SubNav.Links>
      <SubNav.Link href="#home" selected>
        Home
      </SubNav.Link>
      <SubNav.Link href="#documentation">Documentation</SubNav.Link>
      <SubNav.Link href="#support">Support</SubNav.Link>
    </SubNav.Links>
  </SubNav>
))

export const Full = meta.story(() => (
  <SubNav aria-label="Main" full>
    <SubNav.Links>
      <SubNav.Link href="#home" selected>
        Home
      </SubNav.Link>
      <SubNav.Link href="#documentation">Documentation</SubNav.Link>
      <SubNav.Link href="#support">Support</SubNav.Link>
    </SubNav.Links>
  </SubNav>
))
