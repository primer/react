# Component API benchmark target

The sources each check grades against, pinned to exact commits.

## Table of contents

- [Pinned sources](#pinned-sources), L:14
- [ADR-026 requirements](#adr-026-requirements), L:24
- [Other ADRs used by active checks](#other-adrs-used-by-active-checks), L:48
- [Requirement-to-check mapping](#requirement-to-check-mapping), L:65
- [Out of scope for 0.8.0](#out-of-scope-for-080), L:92
- [Deferred decisions](#deferred-decisions), L:98

## Pinned sources

| Source                          | Pin                                                                                                                                                                                                                |
| :------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR-026 parts-based composition | `contributor-docs/adrs/adr-026-parts-based-composition.md` at [#8821](https://github.com/primer/react/pull/8821) head `1fa36948c8e9c8ea6979af51b72c2f84b88895aa`. ADR-026 line numbers below refer to this commit. |
| Other ADRs                      | `contributor-docs/adrs/` at `origin/main` `f9b10db58ca57c4e2822beff119dd6805093d612`.                                                                                                                              |
| Rubric                          | 0.8.0. Scores from earlier rubric versions are not comparable.                                                                                                                                                     |

ADR-024, ADR-025 and ADR-026 are `Proposed`. The grader treats them as the target. A gap against them is an ADR gap with an additive fix. A gap against the component's own docs, types or tests is a current-contract defect. Repin to the merge commit once #8821 lands.

## ADR-026 requirements

**Parts where they help.** Components expose parts where consumers need to arrange their own layouts or combine behavior. Simpler components may not need parts (line 28). Line 34 says every interactive component exposes named parts; the grader follows line 28 and asks whether a documented composition use case needs a part.

**Context over parent-child coupling.** Parts that share state connect through context so consumers can wrap them or move them into their own components. Direct parent-child coupling is avoided unless required, and documented when used (lines 30, 123).

**Rendered parts.** Every part that renders an element has a documented default element and supports `as` and `render`. Passing both is a type and runtime error (lines 35, 135). A root that only provides state and context takes no `as`, `render` or DOM `ref`, and the docs say which parts render an element (line 137).

**`render` forms.** The element form merges the part's props onto the consumer's element; Primer still owns behavior such as `disabled`. The function form receives the part's props, including `ref`, and its state. Custom components passed to `as` or `render` forward `ref` and spread props onto their DOM element (lines 141–156).

**Prop merging (ADR-025).** Primer's handler runs first, then the consumer's. If Primer's handler calls `preventDefault()`, the consumer's handler does not run; `stopPropagation()` alone does not skip it; an `undefined` handler counts as absent. Classes combine with Primer's first. Styles merge shallowly with the consumer winning. Other props: the consumer wins, even with an explicit `undefined`. Refs combine with `useMergedRefs` (lines 36, 160–163).

**Attributes and accessibility.** DOM attributes pass through. Props on the consumer's `render` element win, including roles and ARIA, and the consumer owns the result. Each part documents the roles, ARIA relationships and IDs it supplies and where its props and ref go. A part may restrict `as` to elements its semantics allow (lines 167–170).

**Part docs.** For each component the docs say which parts render an element, their default elements, where props and ref go, what `as` and `render` accept, whether the root only provides state, what each part supplies, the semantics a custom target needs, the state passed to `render`, and callback shapes and reasons (lines 110–117).

**State callbacks.** New callbacks take one object with the value field (`open`, `value`, `checked`), `reason`, the originating `event` when there is one, and `cancel()` when the change can be cancelled. The same interaction uses the same `reason` across components, reusing Invoker Command names where they match (lines 37, 174–195). Existing callbacks keep their signatures (line 43); how to migrate them is deferred (line 101).

**Shared props.** Shared props use the same names, values and defaults across components (line 38).

**Compatibility.** Existing APIs, subcomponent prop handling, root `as` props and slots keep working. Primer keeps its CSS Modules and accessibility defaults (lines 43–46). The MAS grade must not regress (line 119). Adding a wrapping part later is a breaking change (line 124).

**Part names.** The appendix lists **Rename** candidates. Each component proposal settles its own names and keeps existing names working (lines 322–326). The graded renames are Blankslate `Heading` → `Title`, Card `Heading` → `Title`, Dialog `CloseButton` → `Close` and TextInput `Action` → `TrailingAction`. **Add** and **Review** entries are not graded.

## Other ADRs used by active checks

Line numbers refer to `f9b10db`.

| ADR                               | Status                                    | Used by                            |
| :-------------------------------- | :---------------------------------------- | :--------------------------------- |
| `adr-001-typescript.md`           | Adopted                                   | `TYPE-01`, lines 16–20             |
| `adr-011-snapshot-tests.md`       | Adopted in progress                       | `SNAPSHOT-01`, lines 49–78         |
| `adr-015-internal-modules.md`     | Adopted                                   | `EXPORT-01`, lines 32–60           |
| `adr-016-css.md`                  | Adopted                                   | `STYLE-01`, lines 57–98            |
| `adr-019-deprecating-props.md`    | Adopted                                   | `MIG-01`, lines 38–47              |
| `adr-021-css-layers.md`           | Adopted in progress                       | `STYLE-01`, lines 66–107           |
| `adr-022-css-layer-names.md`      | Approved                                  | `STYLE-01`, lines 28–65            |
| `adr-023-stable-selectors-api.md` | Accepted                                  | `SELECTOR-01`, lines 50–59, 73–205 |
| `adr-024-modular-ds.md`           | Proposed; superseded by ADR-026 for parts | `STATE-OWNER`, lines 60–185        |
| `adr-025-prop-merging.md`         | Proposed                                  | `MERGE-*`, lines 22–141            |

## Requirement-to-check mapping

| Check                        | Requirement                                                                                                                                                   | Source                                                                      |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------- |
| `PART-01`                    | Parts exist where a documented composition use case needs them. A state-only root takes no `as`, `render` or DOM `ref`.                                       | ADR-026 lines 28, 34, 137                                                   |
| `PART-DOCS`                  | Every public part is documented with its default element, props and ref target, `as`/`render` acceptance, supplied ARIA and IDs, and custom-target semantics. | ADR-026 lines 110–117, 135, 137, 169–170                                    |
| `WRAPPER-SAFE`               | Parts connect through context. Any `Children` traversal, `cloneElement`, element-type check or slot lookup is required and documented.                        | ADR-026 lines 30, 123                                                       |
| `PART-NAMES`                 | No graded rename is pending.                                                                                                                                  | ADR-026 lines 322–326                                                       |
| `PART-AS`                    | Every rendered part supports `as` and keeps behavior and ref with a custom component. Existing `as` types keep working.                                       | ADR-026 lines 35, 45, 135, 143, 170                                         |
| `PART-RENDER`                | Every rendered part supports `render` in element and function forms, and passing both `as` and `render` is an error.                                          | ADR-026 lines 35, 135, 141–156                                              |
| `MERGE-HANDLER`              | Primer's handler first; `preventDefault()` skips the consumer's; `undefined` is absent.                                                                       | ADR-025; ADR-026 lines 36, 161                                              |
| `MERGE-CLASS`                | Classes combine with Primer's first.                                                                                                                          | ADR-025; ADR-026 line 162                                                   |
| `MERGE-STYLE-ATTR`           | Styles merge shallowly with the consumer winning; other DOM props pass through and the consumer wins.                                                         | ADR-025; ADR-026 lines 162, 167                                             |
| `MERGE-REF`                  | Consumer and internal refs combine with `useMergedRefs`.                                                                                                      | ADR-026 lines 141–142, 163                                                  |
| `MERGE-BEHAVIOR`             | Primer keeps behavior props such as `disabled` working after merging; consumer roles and ARIA on the rendered element win.                                    | ADR-026 lines 141, 168                                                      |
| `STATE-CALLBACK`             | New callbacks use the object shape with `reason`; `event` is typed per reason; `cancel()` only when cancellable. Existing signatures are preserved.           | ADR-026 lines 37, 43, 174–195                                               |
| `STATE-OWNER`                | Controlled and uncontrolled state follows the documented contract and is shared through context.                                                              | ADR-024 lines 60–185; ADR-026 line 137                                      |
| `NAMES-DEFAULTS` (candidate) | Shared props use the same names, values and defaults as other components with the same concept.                                                               | ADR-026 line 38; `.agents/skills/style-guide/docs/component-prop-naming.md` |
| `MIG-01`                     | Recommendations keep released APIs working or name a deprecation path. Applies only to released surface.                                                      | ADR-026 lines 43–45, 124; ADR-019 lines 38–47                               |
| `ACCESS-01` (candidate)      | Primer's default paths keep the pattern's semantics, keyboard support and accessible names.                                                                   | ADR-026 lines 46, 119                                                       |
| `TYPE-01`                    | The package type-checks at the audited SHA.                                                                                                                   | ADR-001 lines 16–20; ADR-026 line 156                                       |
| `EXPORT-01`                  | The component is exported from a public entry and no `internal/` module is exported.                                                                          | ADR-015 lines 32–60                                                         |
| `STYLE-01`                   | Component CSS Modules declare `@layer primer.components.<Name>`.                                                                                              | ADR-016, ADR-021, ADR-022 CSS layer names                                   |
| `SELECTOR-01`                | The root and each locally defined part render `data-component`.                                                                                               | ADR-023 lines 73–205                                                        |
| `SNAPSHOT-01`                | Snapshots target a single element, never the full render tree.                                                                                                | ADR-011 lines 49–78                                                         |
| `REASON-VOCAB` (candidate)   | Callback `reason` values reuse shared and Invoker Command names.                                                                                              | ADR-026 line 176                                                            |

## Out of scope for 0.8.0

These ADR requirements are outside ADR-026's decisions and are not graded: ADR-003 root prop norms (`API-01`), ADR-004 children as API (`CHILD-01`), ADR-009 custom elements, ADR-012 development warnings, ADR-013 file structure, ADR-017 interaction tests, ADR-018 responsive values and ADR-020 live regions. ADR-002, 005, 006, 007, 008, 010 and 014 carry no component API requirement or are superseded. ADR-024's spectrum guidance (`MOD-01`) is folded into `PART-01`.

ADR-026 also defers `data-*` state attribute conventions to the theming work (line 102), so state attribute names are not graded.

## Deferred decisions

ADR-026 defers full Base UI adoption, event handler order changes, migration of existing callbacks to the object form, `data-*` conventions, Base UI interop and rollout order (lines 99–104). Grade against the rules ADR-026 states. Use `UNRESOLVED` only when a verdict depends on a deferred decision. Never record it as `N/A` or invent a default.

Existing callbacks keep their signatures until a component picks a migration path. Record the proposed additive callback name, or a major-version decision, as pending.
