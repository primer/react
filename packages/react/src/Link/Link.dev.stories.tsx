import preview from '../../.storybook/preview'
import Link from '.'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof Link>}>().meta({
  title: 'Components/Link/Dev',
  component: Link,
})

export const Inline = meta.story(() => (
  <div>
    <div style={{display: 'flex', flexDirection: 'column'}} data-a11y-link-underlines="true">
      [data-a11y-link-underlines=true] (inline links have underline)
      <Link href="#">inline: undefined</Link>
      <Link inline={true} href="#">
        inline: true
      </Link>
      <Link inline={false} href="#">
        inline: false
      </Link>
      <br />
      <Link muted={true} inline={true} href="#">
        inline: true, muted: true
      </Link>
    </div>
    <br />
    <div style={{display: 'flex', flexDirection: 'column'}} data-a11y-link-underlines="false">
      [data-a11y-link-underlines=false] (inline has no effect)
      <Link href="#">inline: undefined</Link>
      <Link inline={true} href="#">
        inline: true
      </Link>
      <Link inline={false} href="#">
        inline: false
      </Link>
      <br />
      <Link muted={true} inline={true} href="#">
        inline: true, muted: true
      </Link>
    </div>
  </div>
))
