import preview from '../../../.storybook/preview'
import UnderlineNav from './UnderlineNav'
import {Button} from '../../Button'

const meta = preview.meta({
  title: 'Deprecated/Components/UnderlineNav/Features',
  component: UnderlineNav,
})

export const Actions = meta.story(() => (
  <UnderlineNav aria-label="Main" actions={<Button>Click me</Button>}>
    <UnderlineNav.Link href="#home" selected>
      Home
    </UnderlineNav.Link>
    <UnderlineNav.Link href="#documentation">Documentation</UnderlineNav.Link>
    <UnderlineNav.Link href="#support">Support</UnderlineNav.Link>
  </UnderlineNav>
))
