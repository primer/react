import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'text_input',
  name: 'TextInput',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  stories: [
    'components-textinput--default',
    'components-textinput-features--disabled',
    'components-textinput-features--with-caption',
    'components-textinput-features--visually-hidden-label',
    'components-textinput-features--error',
    'components-textinput-features--success',
    'components-textinput-features--block',
    'components-textinput-features--small',
    'components-textinput-features--large',
    'components-textinput-features--required',
    'components-textinput-features--with-leading-visual',
    'components-textinput-features--with-trailing-icon',
    'components-textinput-features--with-trailing-action',
    'components-textinput-features--with-tooltip-direction',
    'components-textinput-features--with-loading-indicator',
    'components-textinput-features--with-autocomplete-attribute',
  ],
  importPath: '@primer/react',
  props: [
    {
      name: 'aria-label',
      type: 'string',
      description: 'Gives the input an accessible name.',
      required: false,
    },
    {
      name: 'autoComplete',
      type: 'string',
      description: 'Allows input to autofill based on value given.',
      required: false,
    },
    {
      name: 'block',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Creates a full-width input element',
      required: false,
    },
    {
      name: 'characterLimit',
      type: 'number',
      description: 'The maximum number of characters allowed in the input',
      required: false,
    },
    {
      name: 'contrast',
      type: 'boolean',
      defaultValue: 'false',
      deprecated: true,
      description: 'Deprecated. Omit this prop to use the default background.',
      required: false,
    },
    {
      name: 'size',
      type: "'small' | 'medium' | 'large'",
      description: 'Creates a smaller or larger input than the default.',
      required: false,
    },
    {
      name: 'loading',
      type: 'boolean',
      description: 'Whether to show a loading indicator in the input',
      required: false,
    },
    {
      name: 'loaderPosition',
      type: "'auto' | 'leading' | 'trailing'",
      description:
        "Which position to render the loading indicator\n\n- 'auto' (default): at the end of the input, unless a `leadingVisual` is passed. Then, it will render at the beginning\n- 'leading': at the beginning of the input\n- 'trailing': at the end of the input",
      required: false,
    },
    {
      name: 'loaderText',
      type: 'string',
      defaultValue: 'Loading',
      description:
        'Text for screen readers to convey the loading state, should be descriptive and explain what is loading. This prop should only be used if there is visible context explaining what is loading, to ensure that context is provided to all users.',
      required: false,
    },
    {
      name: 'leadingVisual',
      type: 'string | React.ComponentType',
      description: 'Visual positioned on the left edge inside the input',
      required: false,
    },
    {
      name: 'monospace',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Shows input in monospace font',
      required: false,
    },
    {
      name: 'trailingVisual',
      type: 'string | React.ComponentType',
      description: 'Visual positioned on the right edge inside the input',
      required: false,
    },
    {
      name: 'trailingAction',
      type: 'React.ReactElement<HTMLProps<HTMLButtonElement>>',
      description: 'A visual that renders inside the input after the typing area',
      required: false,
    },
    {
      name: 'validationStatus',
      type: "'error' | 'success'",
      description: 'Style the input to match the status',
      required: false,
    },
    {
      name: 'variant',
      type: "'small' | 'medium' | 'large'",

      deprecated: true,
      description: '(Use size) Creates a smaller or larger input than the default.',
      required: false,
    },
    {
      name: 'width',
      type: 'string | number',

      deprecated: true,
      description: '(Use css modules) Set the width of the input',
      required: false,
    },
    {
      name: 'maxWidth',
      type: 'string | number',
      deprecated: true,
      description: '(Use css modules) Set the maximum width of the input',
      required: false,
    },
    {
      name: 'minWidth',
      type: 'string | number',
      deprecated: true,
      description: '(Use css modules) Set the minimum width of the input',
      required: false,
    },
    {
      name: 'icon',
      type: 'React.ComponentType',
      deprecated: true,
      description:
        '(Use leadingVisual or trailingVisual) An Octicon React component. To be used inside of input. Positioned on the left edge.',
      required: false,
    },
    {name: 'ref', type: 'React.RefObject<HTMLInputElement>', required: false, description: 'Ref to the <input>.'},
  ],
  subcomponents: [
    {
      name: 'TextInput.Action',
      props: [
        {
          name: 'aria-label',
          type: 'string',
          description:
            'Text that appears in a tooltip. If an icon is passed, this is also used as the label used by assistive technologies.',
          required: false,
        },
        {
          name: 'tooltipDirection',
          type: "'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'",
          defaultValue: 's',
          description: 'Sets where the tooltip renders in relation to the target.',
          required: false,
        },
        {
          name: 'icon',
          type: 'React.FunctionComponent',
          description: 'The icon to render inside the button',
          required: false,
        },
        {
          name: 'variant',
          type: "'default' | 'primary' | 'invisible' | 'danger'",

          deprecated: true,
          description: "(Deprecated so that only the 'invisible' variant is used) Determine's the styles on a button",
          required: false,
        },
        {
          name: 'ref',
          type: 'React.RefObject<HTMLButtonElement>',
          required: false,
          description:
            'Allows getting a ref to the component instance.\nOnce the component unmounts, React will set `ref.current` to `null`\n(or call the ref with `null` if you passed a callback ref).',
        },
      ],
      passthrough: {
        element: 'button',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attributes',
      },
      displayName: 'Action',
    },
  ],
})
