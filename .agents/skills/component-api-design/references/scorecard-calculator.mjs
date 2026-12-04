import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

export const rubricVersion = '0.17.0'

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
    title: 'Primer and consumer handlers both run',
    intent: "Consumer handlers run without replacing Primer's behavior.",
    pass: "Where both handle an event, both handlers run. An `undefined` handler counts as absent. Order is graded by the `MERGE-HANDLER-ORDER` candidate. When the harness sees only the consumer handler attached, the row is `UNRESOLVED` until a reviewer confirms Primer has no handler for that event.",
    gap: "A consumer handler is dropped or replaces Primer's handler.",
    na: 'The component handles no events.',
    sources: [
      {doc: 'ADR-025', quote: 'both handlers run for the same React event.'},
      {doc: 'ADR-025', quote: 'An `undefined` consumer handler is treated as absent and does not replace the component handler.'},
      {doc: 'ADR-026', quote: 'Passing `undefined` as a handler is the same as not passing one.'},
    ],
  },
  'MERGE-CLASS': {
    section: 3,
    weight: 3,
    method: 'assisted',
    severity: 'NIT',
    title: 'Class names combine',
    intent: "Consumer classes add to Primer's styling.",
    pass: "The rendered element keeps Primer's class and the consumer `className`. A part with no Primer class of its own only needs to keep the consumer class. Order is not graded.",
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
    pass: '`style` merges shallowly with the consumer winning. Other DOM props pass through and the consumer wins, even with `undefined`. ID-list attributes such as `aria-describedby` pass when the merged list keeps the consumer IDs.',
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
    pass: 'Each callback added after ADR-026 takes one object with the value field, `reason`, and `event` typed per reason (required when always present, omitted when never present). `cancel()` appears only on cancellable callbacks. Existing callbacks keep their signatures until the component agrees a migration path (line 176). The `positional-callbacks` command lists existing positional callbacks, and the nightly summary tracks their count.',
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
  'MIG-01': {
    section: 5,
    weight: 5,
    method: 'manual',
    severity: 'FIX',
    title: 'Released APIs keep working or have a versioned migration',
    intent: 'Recommended fixes keep released APIs working.',
    pass: "Every finding's fix is additive, or names a deprecation path and major version.",
    gap: 'A fix removes or changes a released API without a migration path.',
    na: 'Every fix only adds new API.',
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Existing subcomponents keep their prop handling, and existing callbacks keep their signatures',
      },
      {
        doc: 'ADR-026',
        quote: "We'll need to choose these carefully and follow Primer's versioning policy when they change.",
      },
      {doc: 'ADR-019', quote: 'Add the `@deprecated` TS notice, if possible, to the corresponding type'},
    ],
  },
  'ACCESS-01': {
    section: 5,
    weight: 4,
    method: 'assisted',
    severity: 'FIX',
    title: 'Default paths keep their accessible semantics',
    intent: 'Primer keeps its accessibility defaults on the default path, including after an element swap.',
    pass: 'The harness finds a named element with the expected role in the rendered story, every ARIA ID reference resolves, each `as` swap keeps a named role, and a reviewer finds tests that cover keyboard and focus.',
    gap: 'A harness assertion fails, or a reviewer finds a required role, name, keyboard or focus behavior missing.',
    na: 'Never. `NOT MEASURED` without a harness case, or when the harness sees no role, such as a closed overlay.',
    judgment: [
      "Grade only what the evidence shows. The harness proves role, name and ID references on the rendered story and after each `as` swap. A reviewer reads the component's tests for keyboard and focus coverage. Without a harness case, report `NOT MEASURED` with the reason. Parts the graded story does not render stay `UNRESOLVED`.",
    ],
    sources: [
      {doc: 'ADR-026', quote: "The component's MAS grade shouldn't regress"},
      {
        doc: 'ADR-026',
        quote:
          "We'll reuse Primer's behavior code, types, CSS Modules, and accessibility defaults across parts and configured components as much as possible",
      },
    ],
  },
  'TYPE-01': {
    section: 5,
    weight: 2,
    method: 'deterministic',
    severity: 'FIX',
    title: 'Public types compile',
    intent: 'Public types compile.',
    pass: '`npx tsc --noEmit -p packages/react` exits 0.',
    gap: 'The type check fails.',
    na: 'Never.',
    sources: [{doc: 'ADR-001', quote: 'We will rewrite Primer React components in TypeScript.'}],
  },
  'EXPORT-01': {
    section: 5,
    weight: 1,
    method: 'deterministic',
    severity: 'FIX',
    title: 'The component is exported and is not an internal module',
    intent: 'Public API is reachable and internals are not.',
    pass: 'TypeScript shows the component exported from a public entry (`src/index.ts`, `experimental` or `next`). The check script only grades components outside `src/internal`.',
    gap: 'The component is not exported from a public entry.',
    na: 'Never.',
    sources: [
      {
        doc: 'ADR-015',
        quote: 'Adopt a convention in Primer React where internal modules live in the `src/internal` folder.',
      },
    ],
  },
  'STRUCTURE-01': {
    section: 5,
    weight: 1,
    method: 'deterministic',
    severity: 'NIT',
    title: 'Component has its own directory',
    intent: 'Contributors and tools find each component in one predictable place.',
    pass: 'The component lives in its own PascalCase directory directly under `src/`, or under `src/experimental/` or `src/next/` while staged.',
    gap: "The component lives in another component's directory or a non-PascalCase directory.",
    na: 'Never.',
    sources: [
      {doc: 'ADR-013', quote: 'Every component should have its own PascalCased directory directly under `src/`'},
    ],
  },
  'SELECTOR-01': {
    section: 5,
    weight: 1,
    method: 'deterministic',
    severity: 'NIT',
    title: 'Rendered parts carry data-component',
    intent: 'Consumers and tests can target the root and parts.',
    pass: 'A leaf root renders `data-component="<Name>"`; each locally defined part renders `data-component="<Name>.<Part>"`.',
    gap: 'A required `data-component` is missing.',
    na: 'Every part is defined by another component.',
    sources: [
      {
        doc: 'ADR-023',
        quote:
          'All Primer components, slots and meaningful parts will receive a `data-component` attribute on their root.',
      },
    ],
  },
  'SNAPSHOT-01': {
    section: 5,
    weight: 1,
    method: 'deterministic',
    severity: 'NIT',
    title: 'Tests avoid render-tree snapshots',
    intent: 'Snapshots stay focused.',
    pass: 'Snapshots target single elements, or there are none.',
    gap: 'A test snapshots `container`, `baseElement`, `document.body` or `asFragment()`.',
    na: 'No tests.',
    sources: [{doc: 'ADR-011', quote: 'Avoid using "catch-all" snapshot tests for React components'}],
  },
  // Candidates: weight 0, graded and shown, not scored. A new rubric version can give one weight.
  'REASON-VOCAB': {
    section: 4,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: 'Callback reasons reuse shared names',
    intent: 'The same interaction reports the same `reason` everywhere.',
    pass: 'Object-form callback reasons reuse shared reason names and Invoker Command names where they match.',
    gap: 'A reason renames an existing shared reason or command.',
    sources: [
      {doc: 'ADR-026', quote: "We'll reuse field names and `reason` values for the same behavior across components."},
    ],
  },
  'PARTS-STORY': {
    section: 1,
    weight: 0,
    method: 'deterministic',
    severity: 'NIT',
    title: 'A story composes the parts',
    intent: 'The parts API can be graded and seen in Storybook.',
    pass: 'The `Default (With Parts)` story, or `Default` when there is none, renders every part. `NOT MEASURED` without a harness run.',
    gap: 'A part is rendered by neither story. Fix: add a `Default (With Parts)` story that composes the parts.',
    na: 'The component has no parts.',
    sources: [
      {
        doc: 'ADR-026',
        quote: 'Components will expose parts where consumers need to arrange their own layouts or combine behavior.',
      },
    ],
  },
  'MERGE-HANDLER-ORDER': {
    section: 3,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: "Consumer handler runs after Primer's",
    intent: 'Handler order is the same across components, so a consumer can rely on it.',
    pass: "Where the harness can see the order, the consumer's handler runs after Primer's. The order is visible when Primer's handler calls `preventDefault()` or `stopPropagation()`. `NOT MEASURED` when no part shows the order.",
    gap: "The consumer's handler runs before Primer's.",
    sources: [
      {doc: 'ADR-026', quote: "Primer's event handler runs first, then the consumer's."},
      {doc: 'ADR-025', quote: 'The component handler runs first.'},
    ],
  },
  'CUSTOM-ELEMENT-01': {
    section: 5,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: 'Custom elements have a reason',
    intent:
      'A custom element adds DOM and SSR cost, so it needs client-side behavior or a ShadowDOM benefit to justify it.',
    pass: 'Each custom element the component renders provides client-side behavior or a ShadowDOM benefit. N/A when the component renders none.',
    gap: 'A custom element replaces a native element that already provides the semantics and UI.',
    sources: [
      {
        doc: 'ADR-009',
        quote:
          'Where there is no client side behaviour nor no benefit to using ShadowDOM, a Custom Element should not be used.',
      },
      {
        doc: 'ADR-009',
        quote:
          'Where existing built in HTML elements provide the necessary semantics and UI required, we should continue to use those.',
      },
    ],
  },
  'WARN-01': {
    section: 5,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: 'Warnings are development-only',
    intent: 'Development warnings stay out of production bundles and point at a real misuse.',
    pass: 'Every warning goes through `warning()` or a `__DEV__` block and describes a reachable invalid or discouraged usage. N/A when the component emits none.',
    gap: 'A `console.warn` or `console.error` runs outside `__DEV__`, or a warning describes usage that cannot happen.',
    sources: [
      {
        doc: 'ADR-012',
        quote:
          'When a contributor would like to communicate a warning to a developer, they should use the `warning()` helper.',
      },
      {
        doc: 'ADR-012',
        quote:
          'Code that is meant for development-only warnings or checks **must** be wrapped within a `__DEV__` block.',
      },
    ],
  },
  'RESP-01': {
    section: 5,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: 'Responsive values bridge through data attributes',
    intent: 'Responsive values must not shift layout during server rendering.',
    pass: 'Responsive props render `data-*` attributes that CSS reads per breakpoint. N/A when the component has no responsive props.',
    gap: 'A responsive prop is resolved in JavaScript, for example with `useResponsiveValue`, to drive layout or styles.',
    sources: [
      {
        doc: 'ADR-018',
        quote:
          'Authors should use data attributes to bridge between responsive values in JavaScript and the corresponding styles in CSS.',
      },
    ],
  },
  'LIVE-01': {
    section: 5,
    weight: 0,
    method: 'assisted',
    severity: 'NIT',
    title: 'Announcements use the shared live region',
    intent: "Announcements go through one shared mechanism so they don't collide or repeat.",
    pass: 'Status and alert announcements use `AriaStatus`, `AriaAlert` or `announce()` from the shared live region. N/A when the component announces nothing. Comments are not checked.',
    gap: 'The component renders its own `aria-live`, `role="status"` or `role="alert"` region.',
    sources: [
      {
        doc: 'ADR-020',
        quote: 'Within `@primer/react`, we should lint against usage of `aria-live` and the corresponding roles',
      },
      {
        doc: 'ADR-020',
        quote: 'Primer React will make use of a `live-region` custom element from `@primer/live-region-element`.',
      },
    ],
  },
  // Unscored until Primer adopts ADR-021 and ADR-022 CSS layers.
  'STYLE-01': {
    section: 5,
    weight: 0,
    method: 'deterministic',
    severity: 'NIT',
    title: 'CSS Modules use the component cascade layer',
    intent: 'Component styles sit in the component cascade layer.',
    pass: 'Every non-story CSS Module declares `@layer primer.components.<Name>`.',
    gap: 'A CSS Module has no component layer.',
    na: 'No CSS Modules.',
    sources: [
      {doc: 'ADR-021', quote: 'use a CSS layer to create a stable selector specificity.'},
      {doc: 'ADR-022', quote: 'Below is the list of CSS layers that we will use in Primer.'},
    ],
  },
}

const adrPath = name => `contributor-docs/adrs/${name}.md`
const mainSha = '825fa0b85b3e602c73cbd5c23e432a6dfc11e39e'

// Pinned documents that checks quote.
export const sourceDocuments = {
  'ADR-001': {path: adrPath('adr-001-typescript'), sha: mainSha},
  'ADR-003': {path: adrPath('adr-003-prop-norms'), sha: mainSha},
  'ADR-004': {path: adrPath('adr-004-children-as-api'), sha: mainSha},
  'ADR-009': {path: adrPath('adr-009-behavior-isolation'), sha: mainSha},
  'ADR-011': {path: adrPath('adr-011-snapshot-tests'), sha: mainSha},
  'ADR-012': {path: adrPath('adr-012-development-warnings'), sha: mainSha},
  'ADR-013': {path: adrPath('adr-013-file-structure'), sha: mainSha},
  'ADR-015': {path: adrPath('adr-015-internal-modules'), sha: mainSha},
  'ADR-018': {path: adrPath('adr-018-responsive-values'), sha: mainSha},
  'ADR-019': {path: adrPath('adr-019-deprecating-props'), sha: mainSha},
  'ADR-020': {path: adrPath('adr-020-live-regions'), sha: mainSha},
  'ADR-021': {path: adrPath('adr-021-css-layers'), sha: mainSha},
  'ADR-022': {path: adrPath('adr-022-css-layer-names'), sha: mainSha},
  'ADR-023': {path: adrPath('adr-023-stable-selectors-api'), sha: mainSha},
  'ADR-024': {path: adrPath('adr-024-modular-ds'), sha: mainSha},
  'ADR-025': {path: adrPath('adr-025-prop-merging'), sha: mainSha},
  'ADR-026': {path: adrPath('adr-026-parts-based-composition'), sha: mainSha},
  'Prop naming guide': {path: '.agents/skills/style-guide/docs/component-prop-naming.md', sha: mainSha},
}

export const rubricPath = '.agents/skills/component-api-design/references/rubric.md'
export const catalogPath = '.agents/skills/component-api-design/references/scorecard-calculator.mjs'

// Explicit <a id> anchors in rubric.md for the terms a scorecard links.
export const rubricAnchors = {
  classifications: {
    'ADR GAP': 'classification-adr-gap',
    DEFECT: 'classification-contract-defect',
    CANDIDATE: 'candidate-checks',
  },
  severities: {BLOCK: 'severity-block', FIX: 'severity-fix', NIT: 'severity-nit'},
}

const githubBlob = (sha, path) => `https://github.com/primer/react/blob/${sha}/${path}`
const lineAnchor = ({start, end}) => (start === end ? `L${start}` : `L${start}-L${end}`)
const assertSha = sha => assert(/^[0-9a-f]{40}$/.test(sha ?? ''), 'rubricSha must be a full commit SHA')

export function rubricUrl(rubricSha, anchor) {
  assertSha(rubricSha)
  return `${githubBlob(rubricSha, rubricPath)}#${anchor}`
}

// Line of each check and section entry in this file. Links use it with the commit the rubric was run at.
let catalogLines
function catalogLine(key) {
  catalogLines ??= readFileSync(new URL(import.meta.url), 'utf8').split('\n')
  const pattern = typeof key === 'number' ? `  ${key}: '` : `  '${key}': {`
  const index = catalogLines.findIndex(line => line.startsWith(pattern))
  assert(index >= 0, `No catalog entry for ${key}`)
  return index + 1
}

export function documentUrl(doc) {
  const document = sourceDocuments[doc]
  assert(document, `Unknown source document ${doc}`)
  return githubBlob(document.sha, document.path)
}

export function catalogUrl(rubricSha, key) {
  assertSha(rubricSha)
  const line = catalogLine(key)
  return `${githubBlob(rubricSha, catalogPath)}?plain=1#${lineAnchor({start: line, end: line})}`
}

// Reads a pinned document with git. A shallow checkout fetches the commit once, then reads again.
const documentCache = new Map()
const gitDirectory = new URL('.', import.meta.url).pathname
export function readPinnedDocument({path, sha}) {
  const key = `${sha}:${path}`
  if (documentCache.has(key)) return documentCache.get(key)
  const show = () => execFileSync('git', ['show', key], {cwd: gitDirectory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']})
  let text
  // Parallel test files can fetch at once and collide on git's lock, so read again after each attempt.
  for (let attempt = 0; text === undefined && attempt < 4; attempt++) {
    try {
      text = show()
    } catch {
      try {
        execFileSync('git', ['fetch', '--no-tags', '--quiet', '--depth=1', 'origin', sha], {cwd: gitDirectory, stdio: 'ignore'})
      } catch {
        execFileSync('sleep', [String(attempt + 1)])
      }
    }
  }
  if (text === undefined) throw new Error(`Cannot read ${key}. Fetch commit ${sha} so check sources can be resolved.`)
  documentCache.set(key, text)
  return text
}

const normalize = text => text.replace(/\s+/g, ' ')

// Finds a quote in a document, ignoring line breaks and repeated spaces, and returns its line range.
export function findQuote(text, quote) {
  const lineOf = []
  let flat = ''
  let line = 1
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (/\s/.test(char)) {
      if (!flat.endsWith(' ')) {
        flat += ' '
        lineOf.push(line)
      }
      if (char === '\n') line++
    } else {
      flat += char
      lineOf.push(line)
    }
  }
  const index = flat.indexOf(normalize(quote).trim())
  if (index < 0) return null
  return {start: lineOf[index], end: lineOf[index + normalize(quote).trim().length - 1]}
}

export function resolveSource({doc, quote}, readDocument = readPinnedDocument) {
  const document = sourceDocuments[doc]
  assert(document, `Unknown source document ${doc}`)
  const range = findQuote(readDocument(document), quote)
  assert(range, `Quote not found in ${doc} (${document.path} at ${document.sha}): "${quote}"`)
  const lines = range.start === range.end ? `${range.start}` : `${range.start}-${range.end}`
  return {
    doc,
    path: document.path,
    sha: document.sha,
    quote,
    lines,
    url: `${githubBlob(document.sha, document.path)}?plain=1#${lineAnchor(range)}`,
  }
}

// Link data for every check, for scorecards and issue sync.
export function checkReferences(rubricSha, readDocument = readPinnedDocument) {
  assertSha(rubricSha)
  return Object.fromEntries(
    Object.entries(checks).map(([id, check]) => [
      id,
      {
        id,
        title: check.title,
        section: check.section,
        candidate: check.weight === 0,
        url: catalogUrl(rubricSha, id),
        sectionUrl: catalogUrl(rubricSha, check.section),
        rule: check.sources[0].quote,
        sources: check.sources.map(source => resolveSource(source, readDocument)),
      },
    ]),
  )
}

// The check catalog as Markdown, for run artifacts and the grading agent.
export function renderCatalog(readDocument = readPinnedDocument) {
  const sourceLinks = check =>
    check.sources
      .map(source => resolveSource(source, readDocument))
      .map(source => `[${source.doc} L${source.lines.replace('-', '–')}](${source.url})`)
      .join(', ')
  const detail = (id, check) => [
    `#### ${id}: ${check.title}`,
    '',
    `${check.method} · ${check.severity} · weight ${check.weight}${check.weight === 0 ? ' (candidate)' : ''} · ${sourceLinks(check)}`,
    '',
    `**Rule:** ${check.sources[0].quote}`,
    '',
    `**Intent:** ${check.intent}`,
    '',
    `**Pass:** ${check.pass}`,
    '',
    `**Gap:** ${check.gap}`,
    ...(check.na ? ['', `**N/A:** ${check.na}`] : []),
    ...(check.judgment ?? []).flatMap(text => ['', text]),
    '',
  ]
  const lines = [
    `# Component API check catalog (rubric ${rubricVersion})`,
    '',
    'Generated by `node script/component-api-checks.mjs catalog` from `scorecard-calculator.mjs`.',
    '',
    '| Section | Weight | Checks |',
    '| :-- | --: | :-- |',
    ...Object.entries(sections).map(([number, name]) => {
      const sectionChecks = Object.entries(checks).filter(([, check]) => check.section === Number(number))
      const weight = sectionChecks.reduce((total, [, check]) => total + check.weight, 0)
      return `| ${number}. ${name} | ${weight} | ${sectionChecks.map(([id, check]) => `\`${id}\` ${check.weight}`).join(', ')} |`
    }),
    '',
    'Checks with weight 0 are candidates: graded and shown, and not scored.',
    '',
  ]
  for (const [number, name] of Object.entries(sections)) {
    lines.push(`## ${number}. ${name}`, '')
    for (const [id, check] of Object.entries(checks))
      if (check.section === Number(number)) lines.push(...detail(id, check))
  }
  return `${lines.join('\n').trimEnd()}\n`
}

const verdicts = new Set(['PASS', 'GAP', 'N/A', 'NOT MEASURED', 'UNRESOLVED'])
export const severities = ['BLOCK', 'FIX', 'NIT']
const classifications = new Set(['ADR GAP', 'DEFECT'])

export function assert(condition, message) {
  if (!condition) throw new Error(message)
}

export function letterGrade(score) {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 60) return 'D'
  return 'F'
}

const text = value => typeof value === 'string' && value.length > 0

// Checks the audit shape: one row per check, a reason for every non-scored verdict, and one finding
// per cause with pinned citations.
export function validateAudit(audit) {
  assert(audit && typeof audit === 'object', 'Audit must be an object')
  const name = audit.component
  assert(text(name), 'Audit component is required')
  assert(/^[0-9a-f]{40}$/i.test(audit.sourceSha), `${name}: sourceSha must be a full Git commit SHA`)
  assert(Array.isArray(audit.checks) && Array.isArray(audit.findings), `${name}: checks and findings must be arrays`)

  const findings = new Map()
  for (const finding of audit.findings) {
    assert(text(finding?.id) && !findings.has(finding.id), `${name}: finding IDs must be unique`)
    const label = `${name}: finding ${finding.id}`
    assert(checks[finding.checkId], `${label} has unknown check ${finding.checkId}`)
    assert(severities.includes(finding.severity), `${label} has invalid severity`)
    assert(classifications.has(finding.classification), `${label} must be an ADR GAP or DEFECT`)
    for (const field of ['title', 'reachableUseCase', 'observedGap', 'additiveFix']) {
      assert(text(finding[field]), `${label} needs ${field}`)
    }
    assert(Array.isArray(finding.citations) && finding.citations.length > 0, `${label} needs citations`)
    for (const citation of finding.citations) {
      assert(text(citation.path) && text(citation.line), `${label} has a citation without a path or line`)
      assert(citation.sha === audit.sourceSha, `${label} citation SHA must match sourceSha`)
    }
    findings.set(finding.id, finding)
  }

  const rows = new Map()
  for (const row of audit.checks) {
    assert(checks[row?.id], `${name}: unknown check ID ${row?.id}`)
    assert(!rows.has(row.id), `${name}: duplicate check row ${row.id}`)
    assert(verdicts.has(row.verdict), `${name}: invalid verdict for ${row.id}: ${row.verdict}`)
    assert(text(row.evidence), `${name}: evidence is required for ${row.id}`)
    if (!['PASS', 'GAP'].includes(row.verdict)) assert(text(row.reason), `${name}: ${row.id} needs a reason`)
    if (row.verdict === 'GAP') {
      assert(findings.has(row.findingId), `${name}: ${row.id} GAP needs a findingId from findings`)
    }
    rows.set(row.id, row)
  }
  for (const id of Object.keys(checks)) assert(rows.has(id), `${name}: missing check row ${id}`)
  for (const finding of findings.values()) {
    const row = rows.get(finding.checkId)
    assert(row.verdict === 'GAP' && row.findingId === finding.id, `${name}: finding ${finding.id} needs a GAP row on ${finding.checkId}`)
  }
}

// score = PASS weight / (PASS + GAP weight) × 100. N/A is excluded; NOT MEASURED and UNRESOLVED rows on
// scored checks are counted next to the score. Sections use the same formula.
function weighed(rows) {
  const sum = verdict => rows.reduce((total, row) => total + (row.verdict === verdict ? checks[row.id].weight : 0), 0)
  const pass = sum('PASS')
  const gap = sum('GAP')
  return {pass, gap, score: pass + gap === 0 ? null : Number(((100 * pass) / (pass + gap)).toFixed(1))}
}

export function calculateAudit(audit) {
  validateAudit(audit)
  const {pass, gap, score} = weighed(audit.checks)
  const open = verdict => audit.checks.filter(row => row.verdict === verdict && checks[row.id].weight > 0).length
  const notMeasured = open('NOT MEASURED')
  const unresolved = open('UNRESOLVED')
  return {
    component: audit.component,
    rubricVersion,
    score,
    grade: score === null ? null : letterGrade(score),
    status: notMeasured + unresolved === 0 ? 'complete' : 'partial',
    notMeasured,
    unresolved,
    passWeight: pass,
    gapWeight: gap,
    sections: Object.entries(sections).map(([id, sectionName]) => ({
      id: Number(id),
      name: sectionName,
      score: weighed(audit.checks.filter(row => checks[row.id].section === Number(id))).score,
      findings: audit.findings.filter(finding => checks[finding.checkId].section === Number(id)).length,
    })),
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const [, , auditPath] = process.argv
    assert(auditPath, 'Usage: node scorecard-calculator.mjs <audit.json>')
    console.log(JSON.stringify(calculateAudit(JSON.parse(readFileSync(auditPath, 'utf8'))), null, 2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
