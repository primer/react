import preview from '../../.storybook/preview'
import Link from '../Link'
import type {ComponentProps} from '../utils/types'

const meta = preview.type<{args: ComponentProps<typeof Link> & {text: string}}>().meta({
  title: 'Components/Link',
  component: Link,
})

export const Playground = meta.story({
  render: ({text, ...args}) => <Link {...args}>{text}</Link>,
  args: {
    text: 'Link',
    href: '#',
    muted: false,
    inline: false,
  },
})

export const Default = meta.story(() => <Link href="#">Links are great</Link>)
