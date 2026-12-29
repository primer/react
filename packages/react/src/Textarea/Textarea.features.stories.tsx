import preview from '../../.storybook/preview'
import {useState} from 'react'
import FormControl from '../FormControl'
import Heading from '../Heading'
import {Stack} from '../Stack'
import Textarea from '../Textarea'

const meta = preview.meta({
  title: 'Components/Textarea/Features',
})

export const Disabled = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea disabled />
    </FormControl>
  </form>
))

export const WithCaption = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <FormControl.Caption>This is a caption</FormControl.Caption>
      <Textarea />
    </FormControl>
  </form>
))

export const VisuallyHiddenLabel = meta.story(() => (
  <form>
    <Heading as="h2" variant="small">
      Primer form title
    </Heading>
    <FormControl>
      <FormControl.Label visuallyHidden>Primer form label</FormControl.Label>
      <Textarea />
      <FormControl.Caption>Label is visually hidden; the title describes the purpose visually</FormControl.Caption>
    </FormControl>
  </form>
))

export const Error = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea />
      <FormControl.Validation variant="error">Something went wrong</FormControl.Validation>
    </FormControl>
  </form>
))

export const Success = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea />
      <FormControl.Validation variant="success">Success</FormControl.Validation>
    </FormControl>
  </form>
))

export const Block = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea block />
    </FormControl>
  </form>
))

export const CustomHeight = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea rows={3} />
    </FormControl>
  </form>
))

export const CustomWidth = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea cols={60} />
    </FormControl>
  </form>
))

export const CustomResizeBehavior = meta.story(() => (
  <Stack as="form">
    <FormControl>
      <FormControl.Label>Resize in either direction (default)</FormControl.Label>
      <Textarea resize="both" />
    </FormControl>
    <FormControl>
      <FormControl.Label>No resize</FormControl.Label>
      <Textarea resize="none" />
    </FormControl>
    <FormControl>
      <FormControl.Label>Horizontal resize</FormControl.Label>
      <Textarea resize="horizontal" />
    </FormControl>
    <FormControl>
      <FormControl.Label>Vertical resize</FormControl.Label>
      <Textarea resize="vertical" />
    </FormControl>
  </Stack>
))

export const AutoSize = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Automatically growing textarea</FormControl.Label>
      <Textarea autoSize />
    </FormControl>
  </form>
))

export const MinimumHeight = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea rows={1} minHeight={100} />
    </FormControl>
  </form>
))

export const MaximumHeight = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea rows={20} maxHeight={200} />
    </FormControl>
  </form>
))

export const WithCharacterLimit = meta.story(() => {
  const [value, setValue] = useState('')

  return (
    <form>
      <FormControl>
        <FormControl.Label>Bio</FormControl.Label>
        <Textarea value={value} onChange={e => setValue(e.target.value)} characterLimit={100} />
      </FormControl>
    </form>
  )
})

export const WithCharacterLimitAndCaption = meta.story(() => {
  const [value, setValue] = useState('')

  return (
    <form>
      <FormControl>
        <FormControl.Label>Bio</FormControl.Label>
        <Textarea value={value} onChange={e => setValue(e.target.value)} characterLimit={100} />
        <FormControl.Caption>Tell us about yourself</FormControl.Caption>
      </FormControl>
    </form>
  )
})

export const WithCharacterLimitExceeded = meta.story(() => {
  const [value, setValue] = useState(
    'This is a very long bio text that will definitely exceed the character limit that we have set for this textarea field. It keeps going and going.',
  )

  return (
    <form>
      <FormControl>
        <FormControl.Label>Bio</FormControl.Label>
        <Textarea value={value} onChange={e => setValue(e.target.value)} characterLimit={100} />
        <FormControl.Caption>Keep it concise</FormControl.Caption>
      </FormControl>
    </form>
  )
})
