import {BookIcon} from '@primer/octicons-react'
import type {Meta, StoryFn} from '@storybook/react-vite'
import {Blankslate} from '../Blankslate'
import type {ComponentProps} from '../utils/types'

export default {
  title: 'Experimental/Components/Blankslate',
  component: Blankslate,
  subcomponents: {
    'Blankslate.Visual': Blankslate.Visual,
    'Blankslate.Heading': Blankslate.Heading,
    'Blankslate.Description': Blankslate.Description,
    'Blankslate.PrimaryAction': Blankslate.PrimaryAction,
    'Blankslate.DefaultAction': Blankslate.DefaultAction,
    'Blankslate.Link': Blankslate.Link,
  },
} as Meta<typeof Blankslate>

export const Default = () => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Welcome to the mona wiki!</Blankslate.Heading>
    <Blankslate.Description>
      Wikis provide a place in your repository to lay out the roadmap of your project, show the current status, and
      document software better, together.
    </Blankslate.Description>
    <Blankslate.PrimaryAction href="#">Create the first page</Blankslate.PrimaryAction>
    <Blankslate.Link href="#">Learn more about wikis</Blankslate.Link>
  </Blankslate>
)

export const Playground: StoryFn<
  ComponentProps<typeof Blankslate> & {primaryAction: boolean; defaultAction: boolean; link: boolean}
> = ({primaryAction, defaultAction, link, ...rest}) => (
  <Blankslate {...rest}>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Welcome to the mona wiki!</Blankslate.Heading>
    <Blankslate.Description>
      Wikis provide a place in your repository to lay out the roadmap of your project, show the current status, and
      document software better, together.
    </Blankslate.Description>
    {primaryAction ? <Blankslate.PrimaryAction href="#">Create the first page</Blankslate.PrimaryAction> : null}
    {defaultAction ? <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction> : null}
    {link ? <Blankslate.Link href="#">Learn more about wikis</Blankslate.Link> : null}
  </Blankslate>
)

Playground.args = {
  border: false,
  narrow: false,
  spacious: false,
  size: 'medium',
  primaryAction: true,
  defaultAction: false,
  link: true,
}

Playground.argTypes = {
  size: {
    controls: {
      options: ['small', 'medium', 'large'],
    },
  },
}
