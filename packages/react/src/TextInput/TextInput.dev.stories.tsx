import preview from '../../.storybook/preview'
import type React from 'react'
import FormControl from '../FormControl'
import TextInput from '.'
import {textInputExcludedControlKeys} from '../utils/story-helpers'

const meta = preview.type<{args: React.ComponentProps<typeof TextInput>}>().meta({
  title: 'Components/TextInput/Dev',
  component: TextInput,
  parameters: {controls: {exclude: textInputExcludedControlKeys}},
})

export const WithCSS = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <TextInput className="testCustomClassnameBorderColor" />
    </FormControl>
  </form>
))
