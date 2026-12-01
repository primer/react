import {defineComponent} from '../../docs/component'

export default defineComponent({
  id: 'issue_label',
  name: 'IssueLabel',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  stories: [
    'experimental-components-issuelabel--default',
    'experimental-components-issuelabel-features--group-of-labels',
    'experimental-components-issuelabel-features--hex-color',
  ],
  importPath: '@primer/react/experimental',
  props: [
    {
      name: 'as',
      type: 'React.ElementType',
      description:
        'The HTML element or React component to render as the root element. When omitted, `href` selects an anchor, `onClick` selects a button, and otherwise a span is used.',
      required: false,
    },
    {name: 'className', type: 'string', description: 'Class name for custom styling', required: false},
    {name: 'fillColor', type: 'string', description: 'The hex code for a custom background color', required: false},
    {
      name: 'variant',
      type: "'pink'\n| 'plum'\n| 'purple'\n| 'indigo'\n| 'blue'\n| 'cyan'\n| 'teal'\n| 'pine'\n| 'green'\n| 'lime'\n| 'olive'\n| 'lemon'\n| 'yellow'\n| 'orange'\n| 'red'\n| 'coral'\n| 'gray'\n| 'brown'\n| 'auburn'",
      defaultValue: "'gray'",
      description: 'Color variant for the background and text color',
      required: false,
    },
  ],
  subcomponents: [],
})
