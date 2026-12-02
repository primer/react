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
}
