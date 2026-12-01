import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'state_label',
  name: 'StateLabel',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'size',
      type: "'small' | 'medium'",
      defaultValue: "'medium'",
      description: 'Sets the size of the state label.',
      required: false,
    },
    {
      name: 'variant',
      type: "'small' | 'normal'",
      defaultValue: "'normal'",
      description: 'Use `size` instead.',
      deprecated: true,
      required: false,
    },
    {
      name: 'status',
      type: "'issueOpened' | 'issueClosed' | 'issueClosedNotPlanned' | 'pullOpened' | 'pullClosed' | 'pullMerged' | 'draft' | 'issueDraft' | 'pullQueued' | 'unavailable' | 'alertOpened' | 'alertFixed' | 'alertDismissed' | 'alertClosed' | 'open' | 'closed' | 'archived'",
      required: true,
      description: 'The status represented by the label. Determines the icon and visual treatment.',
    },
  ],
  subcomponents: [],
})
