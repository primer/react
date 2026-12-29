import preview from '../../.storybook/preview'
import type {ComponentProps} from 'react'
import type {CheckboxProps} from '.'
import Checkbox from '.'
import FormControl from '../FormControl'
import type {FormControlArgs} from '../utils/form-story-helpers'
import {formControlArgTypesWithoutValidation, getFormControlArgsByChildComponent} from '../utils/form-story-helpers'

const excludedControlKeys = ['required', 'value', 'validationStatus']

const meta = preview.type<{args: ComponentProps<typeof Checkbox>}>().meta({
  title: 'Components/Checkbox',
  component: Checkbox,
  parameters: {controls: {exclude: excludedControlKeys}},
})

export const Playground = meta.type<{args: FormControlArgs<CheckboxProps>}>().story({
  render: ({value: _value, checked, ...args}: FormControlArgs<CheckboxProps>) => {
    const {parentArgs, labelArgs, captionArgs} = getFormControlArgsByChildComponent(args)

    return (
      <form>
        <FormControl {...parentArgs}>
          <Checkbox value="default" checked={checked} {...args} />
          <FormControl.Label {...labelArgs} />
          {captionArgs.children && <FormControl.Caption {...captionArgs} />}
        </FormControl>
      </form>
    )
  },
  args: {
    checked: false,
    indeterminate: false,
    visuallyHidden: false,
    disabled: false,
    labelChildren: 'Default checkbox',
    captionChildren: 'Always unchecked unless `checked` is set to true in Storybook controls',
  },
  argTypes: {
    ...formControlArgTypesWithoutValidation,
  },
})

export const Default = meta.story(() => (
  <form>
    <FormControl>
      <Checkbox value="default" />
      <FormControl.Label>Default label</FormControl.Label>
    </FormControl>
  </form>
))
