import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'relative_time',
  name: 'RelativeTime',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  stories: [
    'components-relativetime--default',
    'components-relativetime-features--micro-format',
    'components-relativetime-features--recent-time',
    'components-relativetime-features--count-down-timer',
  ],
  importPath: '@primer/react',
  props: [
    {
      name: 'datetime',
      type: 'string',
      required: false,
      description: 'An ISO8601 time representing the time. When non-empty, it takes precedence over `date`.',
    },
    {
      name: 'date',
      type: 'Date | null',
      description:
        'Instead of passing the `datetime`, it is possible to pass a full `Date` object into the `date` prop',
      required: false,
    },
    {
      name: 'format',
      type: "'auto' | 'micro' | 'elapsed'",
      defaultValue: "'auto'",
      description: 'The format with which to display the time',
      required: false,
    },
    {
      name: 'tense',
      type: "'auto' | 'past' | 'future'",
      defaultValue: "'auto'",
      description: 'The tense to use when displaying a relative time',
      required: false,
    },
    {
      name: 'precision',
      type: "'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'",
      defaultValue: "'second'",
      description: 'The precision to use when displaying an elapsed time',
      required: false,
    },
    {
      name: 'threshold',
      type: 'string',
      defaultValue: "'P30D'",
      description: 'The threshold (ISO8601 duration) to display relative dates within',
      required: false,
    },
    {
      name: 'prefix',
      type: 'string',
      defaultValue: "'on'",
      description: 'The prefix to use when displaying a localised (non relative) date',
      required: false,
    },
    {
      name: 'second',
      type: "'numeric' | '2-digit'",
      description: 'The format with which to render seconds',
      required: false,
    },
    {
      name: 'minute',
      type: "'numeric' | '2-digit'",
      description: 'The format with which to render minutes',
      required: false,
    },
    {
      name: 'hour',
      type: "'numeric' | '2-digit'",
      description: 'The format with which to render hours',
      required: false,
    },
    {
      name: 'weekday',
      type: "'short' | 'long' | 'narrow'",
      description: 'The format with which to render weekdays',
      required: false,
    },
    {
      name: 'day',
      type: "'numeric' | '2-digit'",
      description: 'The format with which to render days',
      required: false,
    },
    {
      name: 'month',
      type: "'numeric' | '2-digit' | 'short' | 'long' | 'narrow'",
      defaultValue: "'numeric'",
      description: 'The format with which to render months',
      required: false,
    },
    {
      name: 'year',
      type: "'numeric' | '2-digit'",
      description: 'The format with which to render years',
      required: false,
    },
    {
      name: 'timeZoneName',
      type: "'long' | 'short' | 'shortOffset' | 'longOffset' | 'shortGeneric' | 'longGeneric'",
      description: 'The format with which to render the time zone',
      required: false,
    },
    {
      name: 'ref',
      type: 'React.RefObject<RelativeTimeElement>',
      description: 'Ref to the rendered `<relative-time>` element on React 19.',
      required: false,
    },
    {
      name: 'noTitle',
      type: 'boolean',
      description: 'Removes the `title` attribute provided on the element by default',
      required: false,
    },
    {
      name: 'attributeChangedCallback',
      type: '(attrName: string, oldValue: unknown, newValue: unknown) => void',

      required: false,
    },
    {name: 'connectedCallback', type: '() => void', required: false},
    {
      name: 'onRelativeTimeUpdated',
      type: 'null | (event: RelativeTimeUpdatedEvent) => void',

      required: false,
    },
    {name: 'update', type: '() => void', required: false},
  ],
  subcomponents: [],
})
