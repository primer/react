import preview from '../../.storybook/preview'
import {BookIcon} from '@primer/octicons-react'
import React from 'react'
import {expect, fn} from 'storybook/test'
import {Button} from '../Button'
import {Blankslate} from '../Blankslate'
import {ConfirmationDialog} from '../ConfirmationDialog/ConfirmationDialog'
import classes from './Blankslate.features.stories.module.css'

const meta = preview.meta({
  title: 'Experimental/Components/Blankslate/Features',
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

export const CustomElements = meta.story(() => (
  <Blankslate as="section" aria-labelledby="custom-blankslate-title" narrow>
    <Blankslate.Visual as="div">
      <BookIcon size="medium" aria-hidden="true" />
    </Blankslate.Visual>
    <Blankslate.Title as="h3" id="custom-blankslate-title">
      No matching pages
    </Blankslate.Title>
    <Blankslate.Description as="div">
      <p>Try another search, or create a page for your team.</p>
      <p>Your existing pages are still available in the wiki.</p>
    </Blankslate.Description>
    <Blankslate.Actions>
      <Blankslate.PrimaryAction as="a" href="#new-page">
        Create a page
      </Blankslate.PrimaryAction>
      <Blankslate.Link href="#wiki">Browse the wiki</Blankslate.Link>
    </Blankslate.Actions>
  </Blankslate>
))

export const CustomActionTarget = meta.type<{args: {onClear: () => void; disabled: boolean}}>().story({
  args: {onClear: fn(), disabled: false},
  render: ({onClear, disabled}) => (
    <Blankslate>
      <Blankslate.Title>No matching pages</Blankslate.Title>
      <Blankslate.Description>Clear your filters to see all wiki pages.</Blankslate.Description>
      <Blankslate.Actions>
        <Blankslate.DefaultAction disabled={disabled} onClick={onClear} render={<Button />}>
          Clear filters
        </Blankslate.DefaultAction>
      </Blankslate.Actions>
    </Blankslate>
  ),
  play: async ({canvas, userEvent, args}) => {
    const button = canvas.getByRole('button', {name: 'Clear filters'})
    if (args.disabled) {
      await expect(button).toBeDisabled()
      await expect(args.onClear).not.toHaveBeenCalled()
    } else {
      await userEvent.click(button)
      await expect(args.onClear).toHaveBeenCalledOnce()
    }
  },
})

export const CustomActionTargetDisabled = CustomActionTarget.extend({
  args: {disabled: true, onClear: fn()},
})

export const RenderCallback = meta.story(() => (
  <Blankslate border size="large" render={(props, state) => <div {...props} data-size={state.size} />}>
    <Blankslate.Title
      render={(props, state) => (
        <h2 {...props} data-size={state.size}>
          {props.children}
        </h2>
      )}
    >
      Your wiki is ready to begin
    </Blankslate.Title>
    <Blankslate.Description>Add a page to share knowledge with your team.</Blankslate.Description>
    <Blankslate.PrimaryAction href="#new-page">Create a page</Blankslate.PrimaryAction>
  </Blankslate>
))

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
