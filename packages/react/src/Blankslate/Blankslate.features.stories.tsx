import preview from '../../.storybook/preview'
import {BookIcon} from '@primer/octicons-react'
import React from 'react'
import {Blankslate} from '../Blankslate'
import {ConfirmationDialog} from '../ConfirmationDialog/ConfirmationDialog'
import classes from './Blankslate.features.stories.module.css'

const meta = preview.meta({
  title: 'Experimental/Components/Blankslate/Features',
  component: Blankslate,
  subcomponents: {
    'Blankslate.Visual': Blankslate.Visual,
    'Blankslate.Heading': Blankslate.Heading,
    'Blankslate.Description': Blankslate.Description,
    'Blankslate.Actions': Blankslate.Actions,
    'Blankslate.PrimaryAction': Blankslate.PrimaryAction,
    'Blankslate.DefaultAction': Blankslate.DefaultAction,
    'Blankslate.Link': Blankslate.Link,
  },
})

export const WithVisual = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
  </Blankslate>
))

export const WithPrimaryActionAsLink = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.PrimaryAction href="#">Primary action</Blankslate.PrimaryAction>
  </Blankslate>
))

export const WithPrimaryActionAsButton = meta.story(() => {
  const [isOpen, setIsOpen] = React.useState(false)
  const onDialogClose = React.useCallback(() => setIsOpen(false), [])

  return (
    <>
      <Blankslate>
        <Blankslate.Visual>
          <BookIcon size="medium" />
        </Blankslate.Visual>
        <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
        <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
        <Blankslate.PrimaryAction onClick={() => setIsOpen(true)}>Primary action</Blankslate.PrimaryAction>
      </Blankslate>
      {isOpen ? (
        <ConfirmationDialog
          title="Delete universe?"
          onClose={onDialogClose}
          confirmButtonContent="Delete it!"
          confirmButtonType="danger"
        >
          Deleting the universe could have disastrous effects, including but not limited to destroying all life on
          Earth.
        </ConfirmationDialog>
      ) : null}
    </>
  )
})

export const WithLinkOnly = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.Link href="#">Learn more</Blankslate.Link>
  </Blankslate>
))

export const WithDefaultActionAsButton = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.DefaultAction>Default action</Blankslate.DefaultAction>
  </Blankslate>
))

export const WithDefaultActionAsLink = meta.story(() => (
  <Blankslate>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.DefaultAction href="#">Default action</Blankslate.DefaultAction>
  </Blankslate>
))

export const WithAllActions = meta.story(() => (
  <Blankslate>
    <Blankslate.Heading>Get started with your project</Blankslate.Heading>
    <Blankslate.Description>Create a repository now, or come back to this later.</Blankslate.Description>
    <Blankslate.Actions>
      <Blankslate.PrimaryAction>Create repository</Blankslate.PrimaryAction>
      <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
      <Blankslate.Link href="#">Learn more about repositories</Blankslate.Link>
    </Blankslate.Actions>
  </Blankslate>
))

export const WithAllActionsNarrow = meta.story(() => (
  <div className={classes.Narrow}>
    <Blankslate>
      <Blankslate.Heading>Get started with your project</Blankslate.Heading>
      <Blankslate.Description>Create a repository now, or come back to this later.</Blankslate.Description>
      <Blankslate.Actions>
        <Blankslate.PrimaryAction>Create repository</Blankslate.PrimaryAction>
        <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>
        <Blankslate.Link href="#">Learn more about repositories</Blankslate.Link>
      </Blankslate.Actions>
    </Blankslate>
  </div>
))

export const WithBorder = meta.story(() => (
  <Blankslate border>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
  </Blankslate>
))

export const Narrow = meta.story(() => (
  <Blankslate border narrow>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
  </Blankslate>
))

export const Spacious = meta.story(() => (
  <Blankslate spacious>
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
  </Blankslate>
))

export const SizeSmall = meta.story(() => (
  <Blankslate border size="small">
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.PrimaryAction href="#">Primary action</Blankslate.PrimaryAction>
    <Blankslate.Link href="#">Learn more</Blankslate.Link>
  </Blankslate>
))

export const SizeLarge = meta.story(() => (
  <Blankslate size="large">
    <Blankslate.Visual>
      <BookIcon size="medium" />
    </Blankslate.Visual>
    <Blankslate.Heading>Blankslate heading</Blankslate.Heading>
    <Blankslate.Description>Use it to provide information when no dynamic content exists.</Blankslate.Description>
    <Blankslate.PrimaryAction href="#">Primary action</Blankslate.PrimaryAction>
    <Blankslate.Link href="#">Learn more</Blankslate.Link>
  </Blankslate>
))
