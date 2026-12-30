import preview from '../../.storybook/preview'
import {BookIcon} from '@primer/octicons-react'
import {Blankslate} from '../Blankslate'
import type {ComponentProps} from '../utils/types'

const meta = preview.meta({
  title: 'Experimental/Components/Blankslate',
  component: Blankslate,
  subcomponents: {
    'Blankslate.Visual': Blankslate.Visual,
    'Blankslate.Title': Blankslate.Title,
    'Blankslate.Heading': Blankslate.Heading,
    'Blankslate.Description': Blankslate.Description,
    'Blankslate.Actions': Blankslate.Actions,
    'Blankslate.PrimaryAction': Blankslate.PrimaryAction,
    'Blankslate.DefaultAction': Blankslate.DefaultAction,
    'Blankslate.Link': Blankslate.Link,
  },
})

export const Default = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Title>Welcome to the mona wiki!</Blankslate.Title>
    <Blankslate.Description>
      Wikis provide a place in your repository to lay out the roadmap of your project, show the current status, and
      document software better, together.
    </Blankslate.Description>
    <Blankslate.PrimaryAction href="#">Create the first page</Blankslate.PrimaryAction>
    <Blankslate.Link href="#">Learn more about wikis</Blankslate.Link>
  </Blankslate>
))

export const Playground = meta
  .type<{args: ComponentProps<typeof Blankslate> & {primaryAction: boolean; defaultAction: boolean; link: boolean}}>()
  .story({
    render: ({primaryAction, defaultAction, link, ...rest}) => (
      <Blankslate {...rest}>
        <Blankslate.Visual>
          <BookIcon size="medium" />
        </Blankslate.Visual>
        <Blankslate.Title>Welcome to the mona wiki!</Blankslate.Title>
        <Blankslate.Description>
          Wikis provide a place in your repository to lay out the roadmap of your project, show the current status, and
          document software better, together.
        </Blankslate.Description>
        <Blankslate.Actions>
          {primaryAction ? <Blankslate.PrimaryAction href="#">Create the first page</Blankslate.PrimaryAction> : null}
          {defaultAction ? <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction> : null}
          {link ? <Blankslate.Link href="#">Learn more about wikis</Blankslate.Link> : null}
        </Blankslate.Actions>
      </Blankslate>
    ),
    args: {
      border: false,
      narrow: false,
      spacious: false,
      size: 'medium',
      primaryAction: true,
      defaultAction: false,
      link: true,
    },
    argTypes: {
      size: {
        controls: {
          options: ['small', 'medium', 'large'],
        },
      },
    },
  })
