import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'select_panel',
  docsId: 'select_panel',
  name: 'SelectPanel',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'items',
      type: 'Array<ItemInput>',
      required: true,
      description: 'A collection of `Item` props and `Item`-level custom `Item` renderers.',
    },
    {
      name: 'title',
      type: 'string | React.ReactElement',
      defaultValue: '"Select an item" or "Select items"',
      description: 'A descriptive title for the panel',
      required: false,
    },
    {
      name: 'subtitle',
      type: 'string | React.ReactElement',
      description: 'When provided, a subtitle is displayed below the title',
      required: false,
    },
    {
      name: 'onOpenChange',
      type: "( open: boolean, gesture: | 'anchor-click' | 'anchor-key-press' | 'click-outside' | 'escape' | 'selection' | 'cancel' ) => void",
      required: true,
    },
    {
      name: 'placeholder',
      type: 'string',
      description: 'Text used in anchor when there are no selected items',
      required: false,
    },
    {
      name: 'placeholderText',
      type: 'string',
      defaultValue: 'Filter items',
      description: 'Text used as placeholder for search input',
      required: false,
    },
    {
      name: 'inputLabel',
      type: 'string',
      defaultValue: 'Same as placeholderText',
      description: 'The aria-label for the filter input',
      required: false,
    },
    {
      name: 'aria-label',
      type: 'string',
      description: 'aria-label to attach to the base DOM node of the list',
      required: false,
    },
    {
      name: 'filterValue',
      type: 'string',
      description: 'The current value of the search input',
      required: false,
    },
    {
      name: 'selected',
      type: 'ItemInput | Array<ItemInput> | undefined',
      required: true,
      description: 'Specify the selected item(s)',
    },
    {
      name: 'open',
      type: 'boolean',
      required: true,
      description: 'Determines whether the overlay portion of the component should be shown or not',
    },
    {
      name: 'anchorId',
      type: 'string',
      description: 'An override to the internal id that will be spread on to the renderAnchor',
      required: false,
    },
    {
      name: 'anchorRef',
      type: 'RefObject<HTMLElement>',
      description:
        'An override to the internal renderAnchor ref that will be used to position the overlay.\nWhen renderAnchor is null this can be used to make an anchor that is detached from ActionMenu.\nAn override to the internal ref that will be spread on to the renderAnchor',
      required: false,
    },
    {
      name: 'onSelectedChange',
      type: '(selected: ItemInput | Array<ItemInput>) => void',
      required: true,
      description: 'Provide a callback called when the selected item(s) change',
    },
    {
      name: 'onFilterChange',
      type: '(value: string, e: ChangeEvent<HTMLInputElement>) => void',
      description: 'Callback when the search input changes',
      required: true,
    },
    {
      name: 'onCancel',
      type: '() => void',
      description: '(Narrow screens and variant=modal) Callback when the user hits cancel or close',
      required: false,
    },
    {
      name: 'overlayProps',
      type: 'Partial<OverlayProps>',
      description: 'See [Overlay props](/react/Overlay#props).',
      required: false,
    },
    {
      name: 'textInputProps',
      type: "Partial<Omit<TextInputProps, 'onChange'>>",
      description:
        'See [TextInput props](/react/TextInput#props). The filter input uses the normal TextInput background by default. Enable `primer_react_select_panel_legacy_contrast` to restore the previous contrast background. An explicit `textInputProps.contrast` value takes precedence over the flag: `true` enables contrast, while `false` or explicitly passing `undefined` disables it. The `contrast` prop remains deprecated.',
      required: false,
    },
    {
      name: 'variant',
      type: "'anchored' | 'modal'",
      description: 'Anchored by default, SelectPanel can be opened as a modal',
      defaultValue: "'anchored'",
      required: false,
    },
    {
      name: 'footer',
      type: 'string | React.ReactElement',
      defaultValue: 'null',
      description: 'Please use `secondaryAction` instead.',
      deprecated: true,
      required: false,
    },
    {
      name: 'message',
      type: "{title: string | React.ReactElement; variant: 'empty' | 'error' | 'warning';  body: React.ReactNode; icon?:React.ComponentType<IconProps>;action?: React.ReactElement;}",
      defaultValue:
        'A default empty message is provided if this option is not configured. Supply a custom empty message to override the default.',
      description: 'Message to display in the panel in case of error or empty results',
      required: false,
    },
    {
      name: 'notice',
      type: "{text: string | React.ReactElement; variant: 'empty' | 'error' | 'warning';}",
      description: 'Optional notice to display on top of the panel',
      required: false,
    },
    {
      name: 'secondaryAction',
      type: 'React.ReactElement',
      defaultValue: 'null',
      description:
        'Secondary action, it will be rendered in the footer of the panel. Use `SecondaryActionButton` or `SecondaryActionLink` for the action.',
      required: false,
    },
    {
      name: 'showSelectedOptionsFirst',
      type: 'boolean',
      description: 'Whether to display the selected items at the top of the list',
      defaultValue: 'true',
      required: false,
    },
    {
      name: 'showSelectAll',
      type: 'boolean',
      defaultValue: 'false',
      description:
        "When `true` and on a multi-select SelectPanel, displays a 'Select all' checkbox that allows users to select or deselect all visible items at once. The checkbox label automatically toggles between 'Select all' and 'Deselect all' based on the current selection state, and shows an indeterminate state when some items are selected.",
      required: false,
    },
    {
      name: 'disableFullscreenOnNarrow',
      type: 'boolean',
      description:
        'Whether to disable fullscreen behavior on narrow viewports. When `true`, the panel will maintain its anchored position regardless of viewport size. When `false`, the panel will go fullscreen on narrow viewports (if feature flag is enabled).',
      defaultValue: 'undefined (uses feature flag default)',
      required: false,
    },
    {
      name: 'loading',
      type: 'boolean',
      defaultValue: 'false',
      description:
        'Whether the panel is in a loading state. When `true`, the panel will display a loading spinner. If `loading` is not provided, the panel will infer the loading state based on the contents of `items` available.',
      required: false,
    },
    {
      name: 'align',
      type: "'start' | 'end' | 'center'",
      defaultValue: "'start'",
      description:
        "Determines the alignment of the panel relative to the anchor. Defaults to 'start' which aligns the left edge of the panel with the left edge of the anchor.",
      required: false,
    },
    {
      name: 'scrollContainerRef',
      type: 'React.Ref<HTMLDivElement | null>',
      defaultValue: 'undefined',
      description: 'A ref assigned to the scrollable container wrapping the ActionList',
      required: false,
    },
    {
      name: 'actionListProps',
      type: 'Partial<ActionListProps>',
      defaultValue: 'undefined',
      description: 'See [ActionList props](/react/ActionList#props).',
      required: false,
    },
    {
      name: 'focusOutBehavior',
      type: "'start' | 'wrap'",
      defaultValue: "'wrap'",
      description: 'Determines how keyboard focus behaves when navigating beyond the first or last item in the list.',
      required: false,
    },
    {
      name: 'onActiveDescendantChanged',
      type: '(newActiveDescendant: HTMLElement | undefined, previousActiveDescendant: HTMLElement | undefined, directlyActivated: boolean) => void | undefined',
      defaultValue: 'undefined',
      description: 'Callback function that is called when the active descendant changes.',
      required: false,
    },
    {
      name: 'virtualized',
      type: 'boolean',
      defaultValue: 'false',
      description:
        'If true, enables client-side list virtualization. Only the visible items plus a small overscan buffer are rendered in the DOM, dramatically improving performance for large lists. Recommended for lists with more than 100 items. Has no effect when `groupMetadata` is provided.',
      required: false,
    },
    {
      name: 'displayInViewport',
      type: 'boolean',
      defaultValue: 'false',
      description:
        'If true, the panel will attempt to fit entirely into the visible viewport, without having to scroll.',
      required: false,
    },
    {name: 'announcementsEnabled', type: 'boolean', required: false},
    {
      name: 'cssAnchorPositioningSettings',
      type: "{ fallbackStrategy?: 'default' | 'none' | 'opposite-side'; disable?: boolean; }",
      required: false,
      description:
        'Settings for CSS anchor positioning behavior when CSS anchor positioning is active.\n\n`fallbackStrategy` controls CSS fallback behavior:\n- `"default"`: use built-in CSS fallback rules.\n- `"none"`: keep the requested side with no CSS fallbacks.\n- `"opposite-side"`: only allow fallback to the opposite side.\n\n`disable`: When `true`, opts this overlay out of native CSS anchor positioning (and the Popover API)\n  even if `primer_react_css_anchor_positioning` is enabled and the browser supports it.',
    },
    {
      name: 'disableSelectOnHover',
      type: 'boolean',
      required: false,
      description: 'If true, disables selecting items when hovering over them with the mouse.',
    },
    {
      name: 'focusPrependedElements',
      type: 'boolean',
      required: false,
      description:
        'Set to true to allow focus to move to elements that are dynamically prepended to the container.\nDefault is false.',
    },
    {name: 'fullScreenOnNarrow', type: 'boolean', required: false},
    {
      name: 'groupMetadata',
      type: "GroupedListProps['groupMetadata']",
      required: false,
      description:
        'A collection of `Group` props (except `items`), plus a unique group identifier\nand `Group`-level custom `Item` or `Group` renderers.',
    },
    {
      name: 'height',
      type: "'auto' | 'fit-content' | 'initial' | 'large' | 'medium' | 'small' | 'xlarge' | 'xsmall'",
      required: false,
    },
    {name: 'id', type: 'string', required: false, description: 'id to attach to the base DOM node of the list'},
    {name: 'initialLoadingType', type: 'InitialLoadingType', required: false},
    {name: 'inputRef', type: 'React.RefObject<HTMLInputElement | null>', required: false},
    {name: 'loadingType', type: 'FilteredActionListLoadingType', required: false},
    {name: 'messageText', type: '{ title: string; description: string; }', required: false},
    {name: 'onInputRefChanged', type: '(ref: React.RefObject<HTMLInputElement | null>) => void', required: false},
    {name: 'onListContainerRefChanged', type: '(ref: HTMLElement | null) => void', required: false},
    {name: 'onSelectAllChange', type: '(checked: boolean) => void', required: false},
    {
      name: 'renderGroup',
      type: 'FCWithSlotMarker<React.PropsWithChildren<ActionListGroupProps>>',
      required: false,
      description:
        'A `List`-level custom `Group` renderer. Every `Group` within this `List`\nwithout a `Group`-level custom `Item` renderer will be rendered using\nthis function component.',
    },
    {
      name: 'renderItem',
      type: 'RenderItemFn',
      required: false,
      description:
        'A `List`-level custom `Item` renderer. Every `Item` within this `List`\nwithout a `Group`-level or `Item`-level custom `Item` renderer will be\nrendered using this function component.',
    },
    {
      name: 'role',
      type: 'AriaRole',
      required: false,
      description: 'The ARIA role describing the function of `List` component. `listbox` is a common value.',
    },
    {
      name: 'scrollBehavior',
      type: 'ScrollBehavior',
      required: false,
      description: 'Determines the scroll behavior of the container when an item is focused.',
      defaultValue: "'auto'",
    },
    {
      name: 'setInitialFocus',
      type: 'boolean',
      required: false,
      description:
        'If true, focus remains where it was and the user must interact to move focus.\nIf false, sets initial focus to the first item in the list when rendered, enabling keyboard navigation immediately.',
    },
    {
      name: 'showItemDividers',
      type: 'boolean',
      required: false,
      description:
        'Whether to display a divider above each `Item` in this `List` when it does not follow a `Header` or `Divider`.',
    },
    {name: 'width', type: "'auto' | 'large' | 'medium' | 'small' | 'xlarge' | 'xxlarge'", required: false},
    {name: 'className', type: 'string', required: false},
  ],
  subcomponents: [
    {
      name: 'SelectPanel.Message',
      displayName: 'Message',
      props: [
        {
          name: 'action',
          type: 'React.ReactElement',
          required: false,
          description:
            'Custom action element to display below the message body.\nThis can be used to render interactive elements like buttons or links.\nEnsure the action element is accessible by providing appropriate ARIA attributes\nand making it keyboard-navigable.',
        },
        {name: 'children', type: 'React.ReactNode', required: true},
        {name: 'className', type: 'string', required: false},
        {
          name: 'icon',
          type: 'React.ComponentType<IconProps>',
          required: false,
          description:
            'Custom icon to display above the title.\nWhen not provided, uses AlertIcon for error/warning states and no icon for empty state.',
        },
        {name: 'title', type: 'string', required: true},
        {name: 'variant', type: "'empty' | 'error' | 'warning'", required: true},
      ],
    },
    {
      name: 'SelectPanel.SecondaryActionButton',
      displayName: 'SecondaryActionButton',
      props: [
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
          type: 'React.ReactElement | React.ElementType<any, keyof JSX.IntrinsicElements> | null',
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
          type: 'React.ElementType<any, keyof JSX.IntrinsicElements> | null',
          required: false,
          description:
            'Trailing action which comes after the trailing visual and is always the last element\nin the button',
        },
        {
          name: 'trailingVisual',
          type: 'React.ReactElement | React.ElementType<any, keyof JSX.IntrinsicElements> | null',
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
    },
    {
      name: 'SelectPanel.SecondaryActionLink',
      displayName: 'SecondaryActionLink',
      props: [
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
        {name: 'download', type: 'string', required: false},
        {name: 'href', type: 'string', required: false},
        {name: 'hrefLang', type: 'string', required: false},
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
          type: 'React.ReactElement | React.ElementType<any, keyof JSX.IntrinsicElements> | null',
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
        {name: 'media', type: 'string', required: false},
        {
          name: 'notificationIndicator',
          type: "'button' | 'leadingVisual'",
          required: false,
          description:
            "Displays a visual indicator for new activity on the button boundary or leading visual.\nThe `leadingVisual` placement requires the `leadingVisual` prop. Consumers are responsible\nfor communicating the indicator's meaning through an accessible label or description.",
        },
        {name: 'ping', type: 'string', required: false},
        {name: 'referrerPolicy', type: 'React.HTMLAttributeReferrerPolicy', required: false},
        {
          name: 'size',
          type: 'Size',
          required: false,
          description: 'Size of the button and fontSize of the text in the button',
        },
        {name: 'target', type: 'string', required: false},
        {
          name: 'trailingAction',
          type: 'React.ElementType<any, keyof JSX.IntrinsicElements> | null',
          required: false,
          description:
            'Trailing action which comes after the trailing visual and is always the last element\nin the button',
        },
        {
          name: 'trailingVisual',
          type: 'React.ReactElement | React.ElementType<any, keyof JSX.IntrinsicElements> | null',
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
    },
  ],
})
