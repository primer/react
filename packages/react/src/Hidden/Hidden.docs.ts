import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'hidden',
  name: 'Hidden',
  status: 'draft',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react/experimental',
  props: [
    {
      name: 'when',
      type: "'narrow' | 'wide' | 'regular' | Array<'narrow' | 'regular' | 'wide'>",
      description: 'In which viewport(s) the children are going to be hidden',
      required: true,
    },
    {name: 'children', type: 'React.ReactNode', required: true},
    {name: 'className', type: 'string', required: false},
    {name: 'style', type: 'React.CSSProperties', required: false},
  ],
  subcomponents: [],
})
