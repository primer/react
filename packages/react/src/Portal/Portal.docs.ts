import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'portal',
  name: 'Portal',
  status: 'alpha',
  a11yReviewed: false,
  importPath: '@primer/react',
  props: [
    {
      name: 'onMount',
      type: 'function',
      description: 'Called when this portal is added to the DOM',
      required: false,
    },
    {
      name: 'containerName',
      type: 'string',
      description:
        'Renders the portal children into the container registered with the given name. If omitted, children are rendered into the default portal root.',
      required: false,
    },
  ],
  subcomponents: [],
})
