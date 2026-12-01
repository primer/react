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
  ],
  subcomponents: [],
})
