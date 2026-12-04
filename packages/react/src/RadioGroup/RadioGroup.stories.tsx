import preview from '../../.storybook/preview'
import Radio from '../Radio'
import RadioGroup from '.'
import FormControl from '../FormControl'
import type {CheckboxOrRadioGroupArgs} from '../utils/form-story-helpers'

const meta = preview.type<{args: CheckboxOrRadioGroupArgs}>().meta({
  title: 'Components/RadioGroup',
  component: RadioGroup,
  parameters: {controls: {exclude: ['aria-labelledby', 'id', 'onChange']}},
})

export const Playground = meta.story({
  render: ({
    disabled,
    required,
    labelChildren = 'Choices',
    visuallyHidden,
    captionChildren,
    validationChildren,
    variant,
  }: CheckboxOrRadioGroupArgs) => {
    const parentArgs = {disabled, required}
    const labelArgs = {children: labelChildren, visuallyHidden}
    const validationArgs = {children: validationChildren, variant}

    return (
      <RadioGroup {...parentArgs} name="defaultRadioGroup">
        {labelArgs.children && <RadioGroup.Label {...labelArgs} />}
        {captionChildren && <RadioGroup.Caption>{captionChildren}</RadioGroup.Caption>}
        <FormControl>
          <Radio value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Radio value="two" defaultChecked />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Radio value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
        {validationArgs.children && <RadioGroup.Validation {...validationArgs} />}
      </RadioGroup>
    )
  },
  args: {
    name: 'defaultRadioGroup',
    disabled: false,
    required: false,
    labelChildren: 'Choices',
    visuallyHidden: false,
    captionChildren: '',
    validationChildren: '',
    variant: 'error',
  },
  argTypes: {
    // CheckboxGroup
    disabled: {
      type: 'boolean',
    },
    required: {
      type: 'boolean',
    },
    // CheckboxGroup.Label
    labelChildren: {
      type: 'string',
      table: {
        category: 'CheckboxGroup.Label',
      },
    },
    visuallyHidden: {
      type: 'boolean',
      table: {
        category: 'CheckboxGroup.Label',
      },
    },
    // CheckboxGroup.Caption
    captionChildren: {
      type: 'string',
      table: {
        category: 'CheckboxGroup.Caption',
      },
    },
    // CheckboxGroup.Validation
    validationChildren: {
      type: 'string',
      table: {
        category: 'CheckboxGroup.Validation',
      },
    },
    variant: {
      control: {
        type: 'radio',
      },
      options: ['error', 'success'],
      table: {
        category: 'CheckboxGroup.Validation',
      },
    },
  },
})

export const Default = meta.story(() => (
  <RadioGroup name="defaultRadioGroup">
    <RadioGroup.Label>Choices</RadioGroup.Label>
    <FormControl>
      <Radio value="one" />
      <FormControl.Label>Choice one</FormControl.Label>
    </FormControl>
    <FormControl>
      <Radio value="two" defaultChecked />
      <FormControl.Label>Choice two</FormControl.Label>
    </FormControl>
    <FormControl>
      <Radio value="three" />
      <FormControl.Label>Choice three</FormControl.Label>
    </FormControl>
  </RadioGroup>
))
