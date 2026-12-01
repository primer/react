import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'label',
  name: 'Label',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'variant',
      type: "| 'default' | 'primary' | 'secondary' | 'accent' | 'success' | 'attention' | 'severe' | 'danger' | 'done' | 'sponsors'",
      defaultValue: "'default'",
      description: 'The color of the label',
      required: false,
    },
    {
      name: 'size',
      type: "'small' | 'large'",
      defaultValue: "'small'",
      description: 'How large the label is rendered',
      required: false,
    },
  ],
  subcomponents: [],
})
