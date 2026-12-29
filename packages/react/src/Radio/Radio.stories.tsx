import preview from '../../.storybook/preview'
import type {RadioProps} from '.'
import FormControl from '../FormControl'
import Radio from '.'
import type {FormControlArgs} from '../utils/form-story-helpers'
import {
  formControlArgs,
  formControlArgTypesWithoutValidation,
  getFormControlArgsByChildComponent,
} from '../utils/form-story-helpers'

const excludedControlKeys = ['required', 'value', 'name', 'validationStatus']

const meta = preview.type<{args: FormControlArgs<RadioProps>}>().meta({
  title: 'Components/Radio',
  component: Radio,
  parameters: {controls: {exclude: excludedControlKeys}},
})

export const Playground = meta.story({
  render: ({value: _value, ...args}: FormControlArgs<RadioProps>) => {
    const {parentArgs, labelArgs, captionArgs} = getFormControlArgsByChildComponent(args)

    return (
      <form>
        <FormControl {...parentArgs}>
          <Radio name="default-radio-name" value="default" {...args} />
          <FormControl.Label {...labelArgs} />
          {captionArgs.children && <FormControl.Caption {...captionArgs} />}
        </FormControl>
      </form>
    )
  },
  argTypes: {
    checked: {
      control: {
        type: 'boolean',
      },
    },
    ...formControlArgTypesWithoutValidation,
  },
  args: {
    value: 'default',
    checked: false,
    ...formControlArgs,
  },
})

export const Default = meta.story(() => (
  <form>
    <FormControl>
      <Radio name="default-radio-name" value="default" />
      <FormControl.Label>Label</FormControl.Label>
    </FormControl>
  </form>
))
