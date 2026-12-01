import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'select',
  name: 'Select',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'block',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Creates a full width input element',
      required: false,
    },
    {
      name: 'placeholder',
      type: 'string',
      description:
        "Placeholder text to show when no option is selected.\nThis option is hidden from the dropdown menu when the 'required' prop is set",
      required: false,
    },
    {
      name: 'size',
      type: "'small' | 'medium' | 'large'",
      description: 'Creates a smaller or larger input than the default.',
      required: false,
    },
    {
      name: 'validationStatus',
      type: "'error' | 'success'",
      description: 'Style the input to match the status',
      required: false,
    },
  ],
  subcomponents: [
    {name: 'Select.OptGroup', displayName: 'OptGroup', props: []},
    {name: 'Select.Option', displayName: 'Option', props: []},
  ],
})
