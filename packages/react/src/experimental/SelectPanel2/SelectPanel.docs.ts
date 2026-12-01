import {defineComponent} from '../../docs/component'

export default defineComponent({
  id: 'select_panel_v2',
  docsId: 'select_panel',
  name: 'SelectPanel',
  status: 'deprecated',
  a11yReviewed: false,
  importPath: '@primer/react/experimental',
  props: [
    {name: 'title', type: 'string', required: true, description: 'A descriptive title for the panel'},
    {name: 'defaultOpen', type: 'boolean', defaultValue: 'false', required: false},
    {
      name: 'description',
      type: 'string',
      description: 'When provided, a description is displayed below the title',
      required: false,
    },
    {
      name: 'variant',
      type: "'anchored' | 'modal'",
      defaultValue: 'anchored',
      description: 'Show the panel anchored to its trigger or as a modal.',
      required: false,
    },
    {
      name: 'selectionVariant',
      type: "'multiple' | 'single' | 'instant'",
      defaultValue: 'multiple',
      description: 'Allow a single selection, multiple selections, or submission as soon as an item is selected.',
      required: false,
    },
    {
      name: 'onSubmit',
      type: '(event: React.FormEvent) => void',
      description: 'Function that will be called when the panel is closed',
      required: false,
    },
    {
      name: 'onCancel',
      type: '() => void',
      description: 'Function that will be called when the selection is submitted',
      required: false,
    },
    {
      name: 'onClearSelection',
      type: '() => void',
      description: 'Function that will be called when the clear selection is selection',
      required: false,
    },
    {
      name: 'anchorRef',
      type: 'React.RefObject<HTMLButtonElement>',
      description: 'Useful for defining an external anchor',
      required: false,
    },
    {
      name: 'open',
      type: 'boolean',
      defaultValue: 'false',
      description: 'If defined, will control the open/closed state of the panel.',
      required: false,
    },
    {
      name: 'children',
      type: 'Array<React.ReactNode>',
      description:
        'Recommended: `SelectPanel.Button`, `SelectPanel.Header`, `ActionList`, `SelectPanel.Loading`, `SelectPanel.Message`, `SelectPanel.Footer`',
      required: true,
    },
    {
      name: 'width',
      type: "| 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge' | 'auto'",
      defaultValue: "'medium'",
      description:
        'Sets the width of the Dialog, pick from our set list of widths, or pass `auto` to automatically set the width based on the contents. `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `480px`, `xlarge` corresponds to `640px`, `xxlarge` corresponds to `960px`.',
      required: false,
    },
    {
      name: 'height',
      type: "| 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | 'fit-content'",
      defaultValue: "'large'",
      description:
        'Sets the height of the `Dialog`, pick from our set list of heights, or pass `fit-content` to set the height based on the contents. `xsmall` corresponds to `192px`, `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `432px`, `xlarge` corresponds to `600px`.',
      required: false,
    },
    {
      name: 'maxHeight',
      type: "'small' | 'large' | 'medium' | 'fit-content' | 'xlarge'",
      defaultValue: "'large'",
      required: false,
    },
    {name: 'anchoredPositionSettings', type: 'Partial<PositionSettings>', required: false},
    {name: 'id', type: 'string', required: false},
    {name: 'className', type: 'string', required: false},
  ],
  subcomponents: [
    {
      name: 'SelectPanel.Button',
      props: [
        {
          name: 'children',
          type: 'React.ReactElement',
          required: true,
          description: 'The content of the button that opens the panel.',
        },
        {
          name: 'alignContent',
          type: 'AlignContent',
          required: false,
          description: 'Content alignment for when visuals are present',
        },
        {
          name: 'block',
          type: 'boolean',
          required: false,
          description: 'Allow a button to fill its container horizontally',
        },
        {name: 'count', type: 'string | number', required: false},
        {
          name: 'icon',
          type: 'React.ExoticComponent<IconProps> | React.ComponentType<IconProps> | React.ReactNode',
          required: false,
          description: 'The icon for the IconButton',
        },
        {name: 'inactive', type: 'boolean', required: false},
        {
          name: 'labelWrap',
          type: 'boolean',
          required: false,
          description: 'Whether the button label should wrap to multiple lines if it is longer than the button width',
        },
        {
          name: 'leadingVisual',
          type: 'React.ReactElement | React.ElementType | null',
          required: false,
          description: 'The leading visual which comes before the button content',
        },
        {
          name: 'loading',
          type: 'boolean',
          required: false,
          description:
            "Specify whether the button is in a loading state. While loading, a spinner replaces the\nbutton's content and the button automatically announces its loading state to screen readers\nthrough a visually hidden live region. Do not add a separate `aria-live` loading message for\nthe button, as that would cause a duplicate announcement.",
        },
        {
          name: 'loadingAnnouncement',
          type: 'string',
          required: false,
          description:
            'The text announced to screen readers through the built-in visually hidden live region when the\nbutton enters its loading state. Requires `loading` to be true.',
          defaultValue: "'Loading'",
        },
        {
          name: 'notificationIndicator',
          type: "'button' | 'leadingVisual'",
          required: false,
          description:
            "Displays a visual indicator for new activity on the button boundary or leading visual.\nThe `leadingVisual` placement requires the `leadingVisual` prop. Consumers are responsible\nfor communicating the indicator's meaning through an accessible label or description.",
        },
        {
          name: 'size',
          type: 'Size',
          required: false,
          description: 'Size of the button and fontSize of the text in the button',
        },
        {
          name: 'trailingAction',
          type: 'React.ElementType | null',
          required: false,
          description:
            'Trailing action which comes after the trailing visual and is always the last element\nin the button',
        },
        {
          name: 'trailingVisual',
          type: 'React.ReactElement | React.ElementType | null',
          required: false,
          description: 'The trailing visual which comes after the button content',
        },
        {
          name: 'variant',
          type: 'VariantType',
          required: false,
          description:
            "Determines the styles on a button, one of 'default' | 'primary' | 'invisible' | 'danger' | 'link'",
        },
      ],
      passthrough: {element: 'Button', url: '/react/Button'},
      displayName: 'Button',
    },
    {
      name: 'SelectPanel.Header',
      props: [
        {
          name: 'children',
          type: 'React.ReactNode',
          description: 'Rendered before the list. Recommended: `SelectPanel.SearchInput`',
          required: false,
        },
        {name: 'onBack', type: '() => void', required: false},
      ],
      displayName: 'Header',
    },
    {
      name: 'SelectPanel.SearchInput',
      props: [
        {
          name: 'onChange',
          type: 'React.ChangeEventHandler<HTMLInputElement>',
          description: 'Callback when input text changes, use this for search/filter',
          required: false,
        },
        {
          name: 'loading',
          type: 'boolean',
          description: 'Useful for subtle loading states while fetching items asynchronously',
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
        {name: 'maxWidth', type: 'string | number', required: false},
        {name: 'minWidth', type: 'string | number', required: false},
        {name: 'monospace', type: 'boolean', required: false},
        {name: 'size', type: 'TextInputSizes', required: false},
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
        {name: 'validationStatus', type: 'FormValidationStatus', required: false},
        {name: 'variant', type: 'TextInputSizes', required: false},
        {name: 'width', type: 'string | number', required: false},
      ],
      passthrough: {element: 'TextInput', url: '/react/TextInput'},
      displayName: 'SearchInput',
    },
    {
      name: 'SelectPanel.Footer',
      props: [
        {
          name: 'children',
          type: 'React.ReactNode',
          description: 'Optional: `<SelectPanel.SecondaryButton>`',
          required: false,
        },
      ],
      displayName: 'Footer',
    },
    {
      name: 'SelectPanel.SecondaryAction',
      props: [
        {
          name: 'variant',
          type: "'button' | 'link' | 'checkbox'",
          description: 'Render the secondary action as a button, link, or checkbox.',
          required: true,
        },
      ],
      displayName: 'SecondaryAction',
    },
    {
      name: 'SelectPanel.Loading',
      props: [
        {name: 'children', type: 'string', description: 'The text shown next to the loading spinner.', required: false},
      ],
      displayName: 'Loading',
    },
    {
      name: 'SelectPanel.Message',
      props: [
        {
          name: 'variant',
          type: "'warning' | 'error' | 'empty'",
          description: 'Show a warning, error, or empty state.',
          required: true,
        },
        {
          name: 'size',
          type: "'inline' | 'full'",
          description: 'Show the message inline or use the full message layout.',
          required: false,
        },
        {name: 'title', type: 'string', description: '`inline` variant does not accept `title`', required: false},
        {name: 'children', type: 'React.ReactNode', description: 'The body of the message.', required: true},
      ],
      displayName: 'Message',
    },
  ],
})
