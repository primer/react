import preview from '../../.storybook/preview'
import {BookIcon} from '@primer/octicons-react'
import {Blankslate} from '../Blankslate'
import type {ComponentProps} from '../utils/types'

const meta = preview.meta({
  title: 'Experimental/Components/Blankslate',
  component: Blankslate,
  subcomponents: {
    'Blankslate.Visual': Blankslate.Visual,
    'Blankslate.Heading': Blankslate.Heading,
    'Blankslate.Description': Blankslate.Description,
    'Blankslate.PrimaryAction': Blankslate.PrimaryAction,
    'Blankslate.SecondaryAction': Blankslate.SecondaryAction,
  },
})

export const Default = meta.story(() => (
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
    <Blankslate.SecondaryAction href="#">Learn more about wikis</Blankslate.SecondaryAction>
  </Blankslate>
))

export const Playground = meta
  .type<{args: ComponentProps<typeof Blankslate> & {primaryAction: boolean; secondaryAction: boolean}}>()
  .story({
    render: ({primaryAction, secondaryAction, ...rest}) => (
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
        {secondaryAction ? (
          <Blankslate.SecondaryAction href="#">Learn more about wikis</Blankslate.SecondaryAction>
        ) : null}
      </Blankslate>
    ),
    args: {
      border: false,
      narrow: false,
      spacious: false,
      size: 'medium',
      primaryAction: true,
      secondaryAction: true,
    },
    argTypes: {
      size: {
        controls: {
          options: ['small', 'medium', 'large'],
        },
      },
    },
  })
