# Proposed component API design principles

**Status: proposed guidance.** These principles guide API design and review; they do not amend released component contracts or change the status of any ADR. A finding against a component's own documented, typed, or released contract is a defect. A mismatch with the accepted benchmark target is an ADR gap with an additive migration path.

Use the [component API design skill](../.agents/skills/component-api-design/SKILL.md) when designing or reviewing changes that affect what consumers can compose, configure, observe, or control.

## Principles

### 1. Give each abstraction a clear job

**Rule:** Classify the public surface as config, presentational, base, utility, leaf, overlay, form control, or collection behavior. State which layer owns structure, styling, state, and interaction. Add a layer only when it serves a named consumer need.

**Applicability:** All components; not every component needs all four modular-DS types.

**Check:** Types, docs, stories, and implementation identify the current public layer and a supported lower-level path when consumers need a variation the high-level API cannot express.

### 2. Expose parts where they help composition

**Rule:** Expose parts for each region or interactive element consumers need to rearrange, wrap, extract, omit, or combine with another component's behavior. Simpler components may not need parts. Every part that renders an element documents its default element, where its props and ref go, what `as` and `render` accept, and the semantics a custom target needs. A root that only provides state and context takes no `as`, `render`, or DOM `ref`. Parts that share state use context or another composition-safe API, and any required parent-child relationship is documented and justified. Preserve existing configured APIs and add the parts path alongside them.

**Applicability:** Components with a composition need. Pure content, component-agnostic utilities, and leaves whose only composition need is element substitution are N/A; judge need together with principle 1.

**Check:** Each part maps to a consumer-reachable region and documents its default element or state-only role, props and ref target, supplied roles, ARIA, and IDs, and the element that receives them. Parts still work when a consumer wraps or extracts them. Keep free-form content in `children`; use props or data when Primer owns, transforms, orders, or constrains content.

### 3. Preserve the root polymorphism contract and substitute every part

**Rule:** Root-level `as` follows adopted [ADR-003](./adrs/adr-003-prop-norms.md) and remains limited to a clear polymorphism need. Every rendered part has both `as` and `render`, including render-element and render-function forms, and passing both is an error. This parts requirement comes from ADR-026 and does not change ADR-003's root-level rule. ADR-022-styled-react places legacy `sx` compatibility at the `@primer/styled-react` boundary; absence of `sx` from `@primer/react` is not a gap.

**Applicability:** Every rendered part. A root without a polymorphism need may remain fixed; pure content and utilities without rendered interaction are N/A.

**Check:** The public type admits supported targets; the default semantic element remains valid; all required behavior props, state, and refs reach the target. The render function receives the part's props, including `ref`, and its state. Preserve all existing `as` and render callback signatures.

### 4. Merge props the same way everywhere

**Rule:** Configured components, internal merges, and parts follow ADR-025, including props on a `render` target. Primer's handler runs first, then the consumer's; if Primer's handler calls `preventDefault()`, the consumer's handler does not run, and `stopPropagation()` alone does not skip it. Classes combine with Primer's first. Styles merge shallowly with the consumer winning; other consumer props win. Refs are merged with `useMergedRefs`. Props on a consumer's render element win, including roles and ARIA; each part documents the roles, ARIA, and IDs it supplies and the element that receives them. Existing subcomponents keep their current prop handling.

**Applicability:** Components with configured/internal merges or rendered parts.

**Check:** Source types and focused runtime tests establish handler order, class/style/attribute precedence, and the final ref target. Docs list the ARIA and behavior props each part supplies.

### 5. Expose meaningful state at its owner

**Rule:** Expose only state consumers need to control, render, or style. Put state on the part that owns it; document each public state attribute and CSS custom property. Keep `data-component` as identity under [ADR-023](./adrs/adr-023-stable-selectors-api.md), not as a substitute for state.

**Applicability:** State-bearing components and parts. Stateless leaves and utilities are N/A for component state; measured values may justify CSS custom properties.

**Check:** Every exposed state value has a defined owner, source, and consumer use. State props, render state, attributes, and styles agree; consumers do not need private class names or DOM traversal.

### 6. Keep controlled and uncontrolled ownership explicit

**Rule:** When component-owned state is consumer-controllable, a controlled value, `default*` initializer, and change callback have matching types and one owner. Controlled state follows the supplied value; uncontrolled state updates internally. The component does not switch ownership silently during its lifetime.

**Applicability:** State-bearing components that expose controlled state. Read-only, fully controlled-by-parent, and stateless APIs are N/A for the inapplicable mode.

**Check:** Public types and focused tests demonstrate initial, controlled, uncontrolled, and controlled-value update behavior for each supported state axis.

### 7. Expose transition callbacks with an additive contract

**Rule:** Expose a callback for each consumer-observable interactive state transition. A new transition callback takes one object containing the proposed value under its normal field and `reason`. Type `event` per reason: required when the reason always has one, omitted when it never does, and optional only when it can occur either way. Include `cancel()` only on callbacks that support cancellation. Use the same `reason` for the same interaction across components. Preserve every existing callback signature; add a parallel callback or use an explicitly versioned migration when the existing callback cannot accept the new contract.

**Applicability:** Interactive components with consumer-observable state transitions. Stateless interactive controls and native DOM callbacks are N/A.

**Check:** Public types, docs, and runtime tests establish the value, reason, per-reason event type, and cancellation behavior where supported. Keep the additive callback's name visible as an unresolved design choice where the component already uses a legacy callback.

### 8. Keep imperative APIs narrow

**Rule:** Prefer declarative props. Add an actions ref or specialized ref only for a named integration need that declarative APIs cannot express; document its target and supported operations.

**Applicability:** Components with external integration needs; ordinary DOM refs remain governed by adopted ADR-003.

**Check:** Every imperative method has a concrete consumer and targets a documented object or element. A specialized ref does not displace the ordinary ref target without a documented reason.

### 9. Define an overlay lifecycle at the overlay owner

**Rule:** Define popup mount policy, portal target, dismissal, focus entry/return, and exit lifecycle at the component or shared primitive that owns those behaviors. Do not claim cross-overlay coordination from matching prop names or a narrow context signal.

**Applicability:** Overlays, dialogs, popovers, menus, tooltips, and controls that own popup content. Other shapes are N/A.

**Check:** The component's documented open/close paths have explicit mount, dismissal, and focus ownership; supported combinations have tests for Escape, outside dismissal, nesting, and trigger availability where applicable.

### 10. Keep semantics, accessibility, and native form behavior with the pattern owner

**Rule:** The component owns the roles, relationships, keyboard model, focus behavior, and native form wiring required by its pattern. Prefer native elements when they provide sufficient semantics and UI. A custom element must provide client-side behavior or a ShadowDOM benefit. Document consumer responsibilities that cannot be provided automatically. Alternate render targets preserve the required contract.

**Applicability:** All rendered components; form-specific checks apply to form controls and components integrated with field context; keyboard checks apply to interactive patterns.

**Check:** The DOM and focused tests verify required semantics and actual native control attributes at the element that performs the interaction or form submission.

### 11. Align common names and defaults

**Rule:** Public exports, prop types, implementation defaults, docs, and stories describe the same contract. Use aligned names and defaults for concepts shared by multiple components. For a shared size concept, use the common `small`, `medium`, `large` scale with `medium` as the default. Keep existing released names and defaults during migration.

**Applicability:** Every public component and part; compare names/defaults only for concepts they share. Styling-state checks apply when state styling is exposed.

**Check:** The documented surface exists in public types and exports, examples compile against it, defaults match implementation, shared concepts align, and stable selectors follow their adopted contract.

### 12. Use shared providers only for shared configuration

**Rule:** Put a setting in context/provider only when it affects multiple descendants and cannot be expressed naturally by local props. State the provider's effect boundary and preserve local overrides where the contract permits them.

**Applicability:** Components or utilities that configure a subtree; standalone leaves are N/A.

**Check:** At least two descendant consumers share the setting, the provider owns one source of truth, and tests establish the boundary and any supported local override.

### 13. Keep component structure discoverable

**Rule:** Put each component in a PascalCase directory directly under `src/`. Expose a component's subcomponents as properties of its exported parent. Name a replacement component with an incremented number rather than an unrelated name.

**Applicability:** Every component implementation; the subcomponent and replacement rules apply only when those cases exist.

**Check:** Verify the directory name and location, inspect public exports for parent-property ownership of subcomponents, and compare replacement names with the component they replace.

## Applicability vocabulary

Use the following shapes to decide whether a check applies: **config** composes a complete pattern from intent/data; **presentational** exposes Primer-styled parts for consumer composition; **base** provides a low-level primitive, often unstyled; **utility** provides component-agnostic behavior or state; **leaf** renders one main semantic control; **overlay** owns a floating or modal lifecycle; **form control** participates in native form or field context; **collection** manages related items, ordering, selection, or keyboard navigation. A component may have more than one shape.

`N/A` requires a reason tied to the component's shape and public contract. Do not mark an item N/A because it is inconvenient to inspect. A mismatch with the accepted benchmark target is an ADR gap, even if the released component never promised that feature. A finding must name a consumer path that can reach the behavior; type-rejected and undocumented inputs are not reachable victims.

## Authority and compatibility

For grading, use the [pinned target baseline](../.agents/skills/component-api-design/references/target-baseline.md). The rubric grades the decisions in ADR-026 plus the few earlier ADRs its baseline checks cite; other ADRs stay in force but are not graded. ADR-022-styled-react keeps legacy `sx` compatibility at the compatibility-package boundary, and ADR-003's root `ref`, `as` and DOM-prop rules still apply. Grade the component's own stated contract separately: a violation of that contract is a `DEFECT`, and a mismatch with the baseline is an `ADR GAP`.

For a released surface, any recommended API change retains existing props, callback signatures, and behavior while adding an opt-in path or a documented versioned migration. Apply release checks only when a recommendation changes an existing published API; all-additive recommendations are not release-dependent. Prefer existing Primer behavior and native platform APIs where they satisfy the contract.

## Review checklist

- Establish the component's public contract from exports, types, docs, stories, and focused tests before evaluating proposed patterns.
- Record contract defects separately from ADR gaps; cite a reachable consumer path and the owning fix.
- Apply only checks relevant to the component's shape; provide a reason for every N/A.
- Keep current API signatures and provide additive migration examples.
- Verify findings against source at a pinned commit before recording them.
