import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'header',
  name: 'Header',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'as',
      type: 'React.ElementType',
      defaultValue: "'header'",
      description: 'Element or component to render instead of the default header.',
      required: false,
    },
  ],
  passthrough: {element: 'header', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/header#attributes'},
  subcomponents: [
    {
      name: 'Header.Item',
      props: [
        {
          name: 'full',
          type: 'boolean',
          description: 'Stretches item to fill the available space',
          required: false,
        },
      ],
      displayName: 'Item',
    },
    {
      name: 'Header.Link',
      props: [
        {name: 'href', type: 'string', description: 'URL to be used for the Link', required: false},
        {
          name: 'as',
          type: 'React.ElementType',
          defaultValue: '"a"',
          description: 'Element or component to render instead of the default anchor.',
          required: false,
        },
        {name: 'to', type: 'string | Location', required: false},
      ],
      passthrough: {element: 'a', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#attributes'},
      displayName: 'Link',
    },
  ],
})
