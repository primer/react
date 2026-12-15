import preview from '../../.storybook/preview'
import Link from '../Link'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof Link>}>().meta({
  title: 'Components/Link/Features',
  component: Link,
})

export const Muted = meta.story(() => (
  <Link href="#" muted>
    Link
  </Link>
))

export const Inline = meta.story(() => (
  <div data-a11y-link-underlines="true">
    <Link inline={true} href="#">
      Link
    </Link>
  </div>
))
