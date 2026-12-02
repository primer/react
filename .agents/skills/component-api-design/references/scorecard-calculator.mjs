export const rubricVersion = '0.10.0'

export const sections = {
  1: 'Parts and structure',
  2: 'Element substitution',
  3: 'Prop merging',
  4: 'State ownership and callbacks',
  5: 'Compatibility and baseline',
}

// The check catalog. Every other description of a check (the `catalog` command, scorecard and issue links)
// is generated from these entries.
// method: deterministic (script verdict), assisted (script gathers evidence, a reviewer decides), manual.
// sources: exact quotes from pinned documents. `resolveSource` finds their lines at run time.
export const checks = {
  'PART-01': {
    section: 1,
    weight: 8,
    method: 'assisted',
    severity: 'FIX',
    title: 'Parts exist where composition needs them',
    intent: 'Consumers can rearrange, wrap, extract or omit regions without forking the component.',
    pass: 'Every documented composition use case (trigger, title, close button, item) has a public part, and a state-only root takes no `as`, `render` or DOM `ref`.',
    gap: 'A documented use case needs a region that has no part, or a state-only root accepts DOM props.',
    na: 'A leaf whose only composition need is element substitution, or a utility.',
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Components will expose parts where consumers need to arrange their own layouts or combine behavior.',
      },
      {doc: 'ADR-026', quote: "These roots don't take `as`, `render`, or a DOM `ref`."},
    ],
  },
  'PART-DOCS': {
    section: 1,
    weight: 8,
    method: 'assisted',
    severity: 'FIX',
    title: 'Each part documents its element, targets, and semantics',
    intent: 'Consumers know what each part renders and what a custom target must provide.',
    pass: 'Each public part is in `docs.json` and its docs state the default element, where props and ref go, what `as` and `render` accept, the roles, ARIA and IDs it supplies, and whether the root only provides state. Documentation of supplied ARIA is graded here only.',
    gap: 'A public part is missing from `docs.json` (deterministic), or a listed item is undocumented.',
    na: 'Never. A leaf documents its root.',
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Each part documents the roles, ARIA relationships, and IDs it supplies, and where its props and ref go',
      },
      {
        doc: 'ADR-026',
        quote:
          'which parts render an element, their default elements, where their props and ref go, what `as` and `render` accept, and whether the root only provides state and context',
      },
    ],
  },
  'WRAPPER-SAFE': {
    section: 1,
    weight: 5,
    method: 'assisted',
    severity: 'FIX',
    title: 'Parts still work inside consumer wrappers',
    intent: 'Parts keep working when a consumer wraps them or moves them into their own component.',
    pass: 'Parts connect through context or slots (`useSlots`, `isSlot`). No `Children.map`, `Children.forEach`, `Children.toArray`, `cloneElement` or element-type check walks consumer `children`, or the docs explain why one is required.',
    gap: 'Code maps over or clones consumer `children`, so a wrapped part is missed or loses props. Fix: share state through context, or iterate through a function such as `renderItem()`.',
    na: 'No parts and no children handling.',
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Direct parent-child coupling should be avoided unless required, and documented when it is.',
      },
      {
        doc: 'ADR-026',
        quote:
          'Parts that share state should connect through context, wherever possible, so consumers can wrap them or move them into their own components.',
      },
    ],
  },
  'PART-NAMES': {
    section: 1,
    weight: 3,
    method: 'assisted',
    severity: 'NIT',
    title: 'Part names match the ADR-026 appendix',
    intent: 'Part names converge on the ADR-026 appendix.',
    pass: "Each part name matches the component's row in the ADR-026 part-name appendix, or a renamed part keeps its old name working.",
    gap: 'A part uses a name the appendix renames, with no alias for the new name.',
    na: 'The component has no parts.',
    judgment: [
      "The script lists the component's parts and which other components use each name. A reviewer compares them with the component's row in the ADR-026 part-name appendix.",
    ],
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Each component proposal settles its own parts and keeps existing names working wherever possible.',
      },
    ],
  },
  'CHILD-01': {
    section: 1,
    weight: 2,
    method: 'assisted',
    severity: 'NIT',
    title: 'Free-form content uses children',
    intent: 'Consumers put their own content in `children` the same way across components.',
    pass: 'Free-form content the consumer owns goes through `children` or a part. Props carry only content Primer formats, places or constrains.',
    gap: 'A string or node prop carries free-form content that `children` or a part should carry.',
    na: 'No props that take React content.',
    judgment: [
      'The script lists `docs.json` props typed `ReactNode`, `ReactElement` or `JSX.Element` other than `children`. A reviewer decides each one. ADR-026 keeps data APIs on configured components and has not decided between configured props and parts, so judge whether the consumer owns the content.',
      'Pass example: `Button` takes its label as `children`. `leadingVisual` and `IconButton.icon` are visuals Primer places and sizes.',
      'Gap example: a `footer: ReactNode` prop that takes free-form layout the consumer builds, where a `Footer` part or `children` would carry it.',
    ],
    sources: [
      {doc: 'ADR-004', quote: 'Prefer using children for “content”'},
      {
        doc: 'ADR-004',
        quote:
          'By using `children` instead of our own custom prop, we can make the API “predictable” for its consumers.',
      },
      {doc: 'ADR-026', quote: 'Consumers choose a configured prop or a part for a given piece of content.'},
    ],
  },
  'PART-AS': {
    section: 2,
    weight: 7,
    method: 'assisted',
    severity: 'FIX',
    title: 'Rendered parts and roots support `as`',
    intent: "Consumers can change a part's element and keep its behavior and ref.",
    pass: 'Every rendered part accepts `as`, or restricts it to elements its semantics allow, and keeps handlers, ARIA and ref on the substituted element.',
    gap: 'A rendered part has no `as`, or loses behavior or ref with `as`.',
    na: 'No rendered parts.',
    sources: [
      {doc: 'ADR-026', quote: 'Every rendered part supports `as` and `render`.'},
      {doc: 'ADR-026', quote: 'A part can restrict `as` to the elements its semantics allow.'},
    ],
  },
  'PART-RENDER': {
    section: 2,
    weight: 6,
    method: 'assisted',
    severity: 'FIX',
    title: 'Rendered parts support `render`',
    intent: "Consumers can put a part's behavior on their own element.",
    pass: 'Every rendered part accepts `render` as an element and as a function that receives props, including `ref`, and state. Passing both `as` and `render` is a type error and a runtime error.',
    gap: 'Any rendered part lacks `render` (deterministic when no `render` prop exists), lacks one form, or accepts both props.',
    na: 'No rendered parts.',
    sources: [
      {doc: 'ADR-026', quote: 'Every rendered part supports `as` and `render`.'},
      {
        doc: 'ADR-026',
        quote:
          "When consumers pass an element, like `render={<Button />}`, Primer merges the part's props with the element's props using the conventions below.",
      },
      {
        doc: 'ADR-026',
        quote:
          "With `render={(props, state) => element}`, consumers get the part's props (including `ref`) and its current state.",
      },
    ],
  },
  'API-01': {
    section: 2,
    weight: 2,
    method: 'deterministic',
    severity: 'NIT',
    title: 'Root props follow ADR-003',
    intent: 'Root props stay within ADR-003, so every component handles `ref`, `theme` and system props the same way.',
    pass: '`docs.json` documents no `sx` or `theme` prop on any part, and the harness shows `ref` reaching the root element. A root that renders no element passes on props alone.',
    gap: '`docs.json` documents `sx` or `theme`, or the harness shows the root dropping `ref`.',
    na: 'Never.',
    sources: [
      {
        doc: 'ADR-003',
        quote: 'Components should not accept Styled System props (except our utility components: `Box` and `Text`)',
      },
      {doc: 'ADR-003', quote: 'Components should not accept a `theme` prop (with the exception of `ThemeProvider`).'},
      {doc: 'ADR-003', quote: 'All components that ultimately render to the DOM should accept a `ref` prop.'},
    ],
  },
  'MERGE-HANDLER': {
    section: 3,
    weight: 6,
    method: 'assisted',
    severity: 'FIX',
    title: 'Primer handler runs first, then the consumer handler',
    intent: "Consumer handlers run without breaking Primer's behavior.",
    pass: "Where both handle an event, Primer's handler runs first. If it calls `preventDefault()` the consumer's handler is skipped; `stopPropagation()` alone does not skip it. An `undefined` handler counts as absent.",
    gap: "A consumer handler is dropped, overwrites Primer's handler, or runs first.",
    na: 'The component handles no events.',
    sources: [
      {doc: 'ADR-026', quote: "Primer's event handler runs first, then the consumer's."},
      {doc: 'ADR-025', quote: 'The component handler runs first.'},
    ],
  },
  'MERGE-CLASS': {
    section: 3,
    weight: 3,
    method: 'assisted',
    severity: 'NIT',
    title: 'Class names combine with Primer first',
    intent: "Consumer classes add to Primer's styling.",
    pass: "`className` is combined with Primer's class first.",
    gap: "A consumer `className` replaces or drops Primer's class.",
    na: 'No rendered element.',
    sources: [
      {doc: 'ADR-026', quote: "Class names are combined, with Primer's first."},
      {doc: 'ADR-025', quote: '`className` values are combined with `clsx`, with the component value first.'},
    ],
  },
  'MERGE-STYLE-ATTR': {
    section: 3,
    weight: 5,
    method: 'assisted',
    severity: 'FIX',
    title: 'Styles merge shallowly; other props let the consumer win',
    intent: 'Consumers can override inline styles and pass DOM attributes.',
    pass: '`style` merges shallowly with the consumer winning. Other DOM props pass through and the consumer wins, even with `undefined`.',
    gap: 'A consumer `style` or DOM attribute is dropped, or Primer silently wins.',
    na: 'No rendered element.',
    sources: [
      {doc: 'ADR-026', quote: "For any other prop, the consumer's value wins, even when it's an explicit `undefined`."},
      {
        doc: 'ADR-026',
        quote: "Styles are merged shallowly, and the consumer's value wins when both set the same property.",
      },
      {doc: 'ADR-026', quote: 'Regular DOM attributes pass through to the rendered element.'},
      {
        doc: 'ADR-025',
        quote:
          '`style` objects are shallowly merged, with the consumer value taking precedence for duplicate properties.',
      },
    ],
  },
  'MERGE-REF': {
    section: 3,
    weight: 6,
    method: 'assisted',
    severity: 'FIX',
    title: 'Refs combine with useMergedRefs',
    intent: 'Consumer refs reach the documented element while Primer keeps its own.',
    pass: 'Internal and consumer refs combine with `useMergedRefs` and point at the documented element.',
    gap: 'A consumer ref is dropped, overwritten or points at a wrapper.',
    na: 'No rendered element.',
    sources: [
      {doc: 'ADR-026', quote: "`mergeProps` doesn't handle refs today, so parts combine them with `useMergedRefs`."},
    ],
  },
  'MERGE-BEHAVIOR': {
    section: 3,
    weight: 4,
    method: 'assisted',
    severity: 'FIX',
    title: 'Behavior props survive merging and consumer ARIA wins',
    intent:
      "Primer keeps a part's behavior when consumers pass their own props, and consumer ARIA on a custom element wins.",
    pass: "Behavior props such as `disabled` keep driving Primer's guards after merging, and consumer roles and ARIA on the rendered element override Primer's.",
    gap: "A behavior prop stops working after merging, or Primer's supplied role or ARIA overrides the consumer's.",
    na: 'No supplied roles, ARIA, IDs or behavior props.',
    sources: [
      {doc: 'ADR-026', quote: "Primer still handles the part's behavior, including `disabled`."},
      {doc: 'ADR-026', quote: "Props on the consumer's `render` element win, including roles and ARIA attributes."},
    ],
  },
  'STATE-CALLBACK': {
    section: 4,
    weight: 9,
    method: 'assisted',
    severity: 'FIX',
    title: 'New state callbacks use the object shape',
    intent: 'Consumers can tell why state changed and cancel it where allowed.',
    pass: 'Each callback added after ADR-026 takes one object with the value field, `reason`, and `event` typed per reason (required when always present, omitted when never present). `cancel()` appears only on cancellable callbacks. Existing callbacks keep their signatures until the component agrees a migration path (line 176).',
    gap: 'A callback added after ADR-026 uses positional arguments or lacks `reason`, or an existing signature changed without an agreed migration.',
    na: 'No consumer-observable state change.',
    sources: [
      {doc: 'ADR-026', quote: 'New state-change callbacks take one object.'},
      {
        doc: 'ADR-026',
        quote: 'New callbacks take one object with the proposed value and information about what prompted the change.',
      },
    ],
  },
  'STATE-OWNER': {
    section: 4,
    weight: 7,
    method: 'assisted',
    severity: 'FIX',
    title: 'Each state value has one controlled or uncontrolled owner',
    intent: 'Each state value has one owner so controlled use stays predictable.',
    pass: 'Each value supports the documented controlled and uncontrolled forms, and parts read it from context.',
    gap: 'A controlled value is ignored or duplicated in internal state, or parts need prop drilling.',
    na: 'No component-owned state.',
    sources: [
      {doc: 'ADR-026', quote: 'Parts that share state should connect through context, wherever possible'},
      {
        doc: 'ADR-026',
        quote: 'A root can manage state, handle callbacks, and connect its parts without adding a DOM element',
      },
      {doc: 'ADR-024', quote: 'Presentational components are accompanied by behavior or state hooks'},
    ],
  },
  'NAMES-DEFAULTS': {
    section: 4,
    weight: 3,
    method: 'assisted',
    severity: 'NIT',
    title: 'Shared props use shared names, values, and defaults',
    intent: 'The same prop means the same thing everywhere.',
    pass: 'Shared props in `docs.json` follow the [prop naming guide](../../style-guide/docs/component-prop-naming.md) and match other components that use them.',
    gap: 'The script finds a guide violation, or a reviewer confirms a difference is unintended.',
    na: 'Never. `NOT MEASURED` without `docs.json`.',
    judgment: [
      'The script reads every `docs.json`. `GAP`: a boolean prop with an `is` prefix, a `size` value outside `xsmall` to `xlarge`, a `size` that has `medium` but defaults to another value, or a `variant` that uses size values.',
      '`UNRESOLVED`: an `onOpenChange` type that differs from other components, a non-boolean `open`, `disabled`, `loading`, `selected` or `expanded` where every other component uses `boolean`, or `open` paired with `onOpen` or `onClose` and no `onOpenChange`. A reviewer marks each one `PASS` when the difference is intended, `GAP` with the `findingId` of the other finding when another check owns the cause (for example a callback shape under `STATE-CALLBACK`), or `GAP`.',
      'The script skips the shape of `on*` callbacks. `STATE-CALLBACK` grades that.',
    ],
    sources: [
      {doc: 'ADR-026', quote: 'Shared props use the same names, values, and defaults across components.'},
      {
        doc: 'Prop naming guide',
        quote: 'Use these conventions when creating, editing, or evaluating props for Primer React components.',
      },
    ],
  },
}
