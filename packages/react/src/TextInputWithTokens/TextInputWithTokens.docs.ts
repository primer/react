import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'text_input_with_tokens',
  name: 'TextInputWithTokens',
  status: 'deprecated',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'tokens',
      type: 'Array<TokenProps>',
      required: true,
      description: 'The array of tokens to render',
    },
    {
      name: 'onTokenRemove',
      type: '(tokenId: string|number) => void',
      required: true,
      description: 'The function that gets called when a token is removed',
    },
    {
      name: 'tokenComponent',
      type: 'React.ComponentType<any>',
      defaultValue: 'Token',
      description: 'The component used to render each token',
      required: false,
    },
    {
      name: 'maxHeight',
      type: "React.CSSProperties['maxHeight']",
      description:
        'The maximum height of the component. If the content in the input exceeds this height, it will scroll vertically',
      required: false,
    },
    {
      name: 'preventTokenWrapping',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Whether tokens should render inline horizontally. By default, tokens wrap to new lines',
      required: false,
    },
    {
      name: 'size',
      type: "'small' | 'medium' | 'large' | 'xlarge'",
      defaultValue: 'xlarge',
      description: 'The size of the tokens and text input',
      required: false,
    },
    {
      name: 'hideTokenRemoveButtons',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Whether the remove buttons should be rendered in the tokens',
      required: false,
    },
    {
      name: 'validationStatus',
      type: "'error' | 'success'",
      description: 'Style the input to match the status',
      required: false,
    },
    {
      name: 'visibleTokenCount',
      type: 'number',
      description: 'The number of tokens to display before truncating',
      required: false,
    },
    {name: 'block', type: 'boolean', required: false},
    {
      name: 'characterLimit',
      type: 'number',
      required: false,
      description:
        'Optional character limit for the input. If provided, a character counter will be displayed below the input.\nWhen the limit is exceeded, validation styling will be applied.',
    },
    {name: 'contrast', type: 'boolean', required: false},
    {
      name: 'data-component',
      type: 'string',
      required: false,
      description:
        'Stable identifier for the underlying input element.\n\nTODO: next-major: Remove in favor of data-component="TextInput.Input"',
    },
    {name: 'disabled', type: 'boolean', required: false},
    {name: 'icon', type: 'React.ElementType', required: false},
    {
      name: 'leadingVisual',
      type: 'React.ReactNode',
      required: false,
      description: 'A visual that renders inside the input before the typing area',
    },
    {
      name: 'loaderPosition',
      type: "'auto' | 'leading' | 'trailing'",
      required: false,
      description:
        "Which position to render the loading indicator\n'auto' (default): at the end of the input, unless a `leadingVisual` is passed. Then, it will render at the beginning\n'leading': at the beginning of the input\n'trailing': at the end of the input",
    },
    {
      name: 'loaderText',
      type: 'string',
      required: false,
      description: 'Text for screen readers to convey the loading state',
    },
    {
      name: 'loading',
      type: 'boolean',
      required: false,
      description: 'Whether the to show a loading indicator in the input',
    },
    {name: 'maxWidth', type: 'string | number', required: false},
    {name: 'minWidth', type: 'string | number', required: false},
    {name: 'monospace', type: 'boolean', required: false},
    {
      name: 'trailingAction',
      type: 'React.ReactElement<React.HTMLProps<HTMLButtonElement>>',
      required: false,
      description: 'A visual that renders inside the input after the typing area',
    },
    {
      name: 'trailingVisual',
      type: 'React.ReactNode',
      required: false,
      description: 'A visual that renders inside the input after the typing area',
    },
    {name: 'variant', type: 'TextInputSizes', required: false},
    {name: 'width', type: 'string | number', required: false},
  ],
  subcomponents: [],
  passthrough: {element: 'TextInput', url: '/react/TextInput'},
})
