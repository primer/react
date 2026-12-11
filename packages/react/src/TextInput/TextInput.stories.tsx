import preview from '../../.storybook/preview'
import type React from 'react'
import {useState} from 'react'
import FormControl from '../FormControl'
import type {TextInputProps} from '../TextInput'
import TextInput from './TextInputRollout'
import type {FormControlArgs} from '../utils/story-helpers'
import {
  formControlArgs,
  formControlArgTypes,
  getFormControlArgsByChildComponent,
  getTextInputArgTypes,
  textInputExcludedControlKeys,
} from '../utils/story-helpers'
import classes from './TextInput.stories.module.css'

const meta = preview.type<{args: FormControlArgs<TextInputProps>}>().meta({
  title: 'Components/TextInput',
  component: TextInput as React.ForwardRefExoticComponent<
    Omit<TextInputProps, 'variant'> & React.RefAttributes<HTMLInputElement>
  >,
  parameters: {controls: {exclude: textInputExcludedControlKeys}},
})

export const Playground = meta.story({
  render: (args: FormControlArgs<TextInputProps>) => {
    const {parentArgs, labelArgs, captionArgs, validationArgs} = getFormControlArgsByChildComponent(args)
    const {variant: validationVariant, ...inputArgs} = args
    const [value, setValue] = useState('')

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setValue(event.target.value)
    }

    return (
      <form className={classes.Container}>
        <FormControl {...parentArgs}>
          <FormControl.Label {...labelArgs} />
          <TextInput value={value} onChange={handleChange} onInput={handleChange} {...inputArgs} />
          {captionArgs.children && <FormControl.Caption {...captionArgs} />}
          {validationArgs.children && validationVariant && (
            <FormControl.Validation {...validationArgs} variant={validationVariant} />
          )}
        </FormControl>
      </form>
    )
  },
  args: {
    ...formControlArgs,
    type: 'text',
    onChange: () => {},
  },
  argTypes: {
    type: {
      control: {
        type: 'text',
      },
    },
    ...getTextInputArgTypes(),
    ...formControlArgTypes,
  },
})

export const Default = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <TextInput />
    </FormControl>
  </form>
))
