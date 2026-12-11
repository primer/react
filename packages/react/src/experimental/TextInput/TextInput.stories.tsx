import preview from '../../../.storybook/preview'
import {TextInput} from './index'
import FormControl from '../../FormControl'
import {SearchIcon} from '@primer/octicons-react'
import {action} from 'storybook/actions'
import {expect, fn} from 'storybook/test'

const meta = preview.meta({
  title: 'Experimental/Components/TextInput',
  component: TextInput,
})

export const Default = meta.story(() => (
  <FormControl>
    <FormControl.Label>Search files</FormControl.Label>
    <TextInput onChange={action('Search')} />
  </FormControl>
))

export const Playground = meta.story({
  args: {size: 'medium', placeholder: 'Search files', 'aria-label': 'Search files', onChange: action('Search')},
  argTypes: {
    size: {control: 'select', options: ['small', 'medium', 'large']},
    validationStatus: {control: 'select', options: [undefined, 'error', 'success']},
    disabled: {control: 'boolean'},
    loading: {control: 'boolean'},
    block: {control: 'boolean'},
  },
})

export const DefaultWithParts = meta.story({
  name: 'Default (With Parts)',
  args: {onChange: fn()},
  render: ({onChange}) => (
    <FormControl>
      <FormControl.Label>Search files</FormControl.Label>
      <TextInput.Root characterLimit={80}>
        <TextInput.InputGroup>
          <TextInput.LeadingVisual>
            <SearchIcon />
          </TextInput.LeadingVisual>
          <TextInput.Input onChange={onChange} />
          <TextInput.TrailingVisual>All files</TextInput.TrailingVisual>
          <TextInput.TrailingAction aria-label="Run search" icon={SearchIcon} onClick={action('Run search')} />
        </TextInput.InputGroup>
        <TextInput.CharacterCounter />
      </TextInput.Root>
    </FormControl>
  ),
  play: async ({canvas, userEvent, args}) => {
    await userEvent.type(canvas.getByRole('textbox', {name: 'Search files'}), 'README')
    await expect(args.onChange).toHaveBeenCalled()
    await expect(canvas.getByRole('textbox')).toHaveValue('README')
    await expect(
      canvas.getByText('74 characters remaining', {selector: '[data-component="TextInput.CharacterCounter"]'}),
    ).toBeVisible()
  },
})
