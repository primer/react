import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'counter_label',
  name: 'CounterLabel',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'variant',
      type: "'primary' | 'secondary'",
      description:
        "Pass in 'primary' for a darker background and inverse text, or 'secondary' for a lighter background and primary text. Omitting the variant prop renders the default counter scheme",
      required: false,
    },
    {
      name: 'scheme',
      type: "'primary' | 'secondary'",
      description: 'Use `variant` instead.',
      deprecated: true,
      required: false,
    },
    {
      name: 'className',
      type: 'string',
      description: 'Class name(s) for custom styling.',
      required: false,
    },
    {name: 'data-component', type: 'string', required: false},
  ],
  subcomponents: [],
})
