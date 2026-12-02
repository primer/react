# Component API compliance rubric

**Version 0.8.0.** Grades a component against the ADR-026 composition decisions plus a few cheap baseline checks. Scores from earlier versions are not comparable.

## Table of contents

- [Grading modes](#grading-modes), L:21
- [Procedure](#procedure), L:28
- [Sections and weights](#sections-and-weights), L:38
- [Check catalog](#check-catalog), L:50
- [Candidate checks](#candidate-checks), L:114
- [Verdicts and evidence](#verdicts-and-evidence), L:124
- [Findings](#findings), L:139
- [Scoring](#scoring), L:148
- [Check script](#check-script), L:174
- [Audit JSON](#audit-json), L:185
- [Recording results](#recording-results), L:252

The [target baseline](./target-baseline.md) pins each source and maps it to a check.

## Grading modes

| Mode | Scope | Output |
| :-- | :-- | :-- |
| Whole component | One component at a pinned commit. Every active and candidate check gets one row. | Scorecard, audit JSON, calculator result. |
| PR review | Only the API added or changed by the diff, compared against the base. | Findings for the changed API. No grade. |

## Procedure

1. Record the component, import path, docs status and audited SHA.
2. Read the component's own contract: exports, types, `docs.json`, stories and tests. A reachable violation of that contract is a `DEFECT`, recorded in `contractFindings`.
3. Run `node script/component-api-checks.mjs <Component> --type-check`. Copy its rows into the audit. Keep deterministic verdicts as they are. Resolve each `UNRESOLVED` assisted row from the evidence it lists.
4. Grade the remaining checks from source, tests and docs. Use the pass and gap criteria below exactly.
5. Give each `GAP` one finding. Use `COVERED` only when a second check fails for the same cause and shares the fix.
6. Run the calculator on the audit JSON. Copy its numbers into the scorecard; never compute them by hand.
7. Check every `path:line` citation against the audited SHA.

## Sections and weights

| Section | Weight | Checks |
| :-- | --: | :-- |
| 1. Parts and structure | 27 | `PART-01` 9, `PART-DOCS` 9, `WRAPPER-SAFE` 5, `PART-NAMES` 4 |
| 2. Element substitution | 15 | `PART-AS` 8, `PART-RENDER` 7 |
| 3. Prop merging | 27 | `MERGE-HANDLER` 7, `MERGE-CLASS` 4, `MERGE-STYLE-ATTR` 5, `MERGE-REF` 6, `MERGE-BEHAVIOR` 5 |
| 4. State ownership and callbacks | 18 | `STATE-CALLBACK` 10, `STATE-OWNER` 8 |
| 5. Compatibility and baseline | 13 | `MIG-01` 5, `TYPE-01` 2, `EXPORT-01` 2, `STYLE-01` 2, `SELECTOR-01` 1, `SNAPSHOT-01` 1 |

Sections 1 to 4 and `MIG-01` grade what ADR-026 decides. The rest of section 5 holds the default extras: cheap, deterministic checks from baseline ADRs, weighted low so they cannot outweigh the ADR checks. Checks that ADR-026 does not decide, such as accessibility and shared prop names, are candidates.

## Check catalog

**Method.** `deterministic`: the check script decides the verdict. `assisted`: the script or a search gathers evidence and a reviewer decides. `manual`: a reviewer decides from source and docs.

**Classification and severity.** Each finding has one classification and one severity.

| Term | Meaning |
| :-- | :-- |
| <a id="classification-adr-gap"></a>`ADR GAP` | The component does not yet meet ADR-026 or a baseline ADR. Graded at the check's listed severity. |
| <a id="classification-contract-defect"></a>`DEFECT` | The component does not do what its own docs, types or tests promise. Only a reachable defect can be `BLOCK`. |
| <a id="severity-block"></a>`BLOCK` | A reachable contract defect, including a promised accessibility behavior. Caps its section and caps the grade at D. |
| <a id="severity-fix"></a>`FIX` | A gap a consumer hits in a documented use case. Counts toward the section cap. |
| <a id="severity-nit"></a>`NIT` | A low-impact consistency or hygiene gap. Counts toward the section cap. |

**Rendered part.** A public subcomponent, or the root, that renders a DOM element. A root that only provides state and context is not a rendered part.

### Section 1: Parts and structure

| Check | Method | Severity | Source | Intent | Pass | Gap | N/A |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-part-01"></a>`PART-01` | assisted | FIX | Consumers can rearrange, wrap, extract or omit regions without forking the component. | [ADR-026 L28](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L28), [ADR-026 L137](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L137) | Every documented composition use case (trigger, title, close button, item) has a public part, and a state-only root takes no `as`, `render` or DOM `ref`. | A documented use case needs a region that has no part, or a state-only root accepts DOM props. | A leaf whose only composition need is element substitution, or a utility. |
| <a id="check-part-docs"></a>`PART-DOCS` | assisted | FIX | Consumers know what each part renders and what a custom target must provide. | [ADR-026 L169–170](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L169-L170), [ADR-026 L110–117](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L110-L117) | Each public part is in `docs.json` and its docs state the default element, where props and ref go, what `as` and `render` accept, the roles, ARIA and IDs it supplies, and whether the root only provides state. Documentation of supplied ARIA is graded here only. | A public part is missing from `docs.json` (deterministic), or a listed item is undocumented. | Never. A leaf documents its root. |
| <a id="check-wrapper-safe"></a>`WRAPPER-SAFE` | assisted | FIX | Parts keep working when a consumer wraps them or moves them into their own component. | [ADR-026 L30](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L30) | No `Children` traversal, `cloneElement`, element-type check or slot lookup, or each one is required by behavior or semantics and documented. | An undocumented parent-child lookup breaks when a part is wrapped. | No parts and no children handling. |
| <a id="check-part-names"></a>`PART-NAMES` | deterministic | NIT | Part names converge on the ADR-026 appendix (lines 322–326). | [ADR-026 L322–375](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L322-L375) | No graded rename is pending. | A graded old name exists without its new name. | The component has no parts. |

### Section 2: Element substitution

| Check | Method | Severity | Source | Intent | Pass | Gap | N/A |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-part-as"></a>`PART-AS` | assisted | FIX | Consumers can change a part's element and keep its behavior and ref. | [ADR-026 L35](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L35), [ADR-026 L170](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L170) | Every rendered part accepts `as`, or restricts it to elements its semantics allow, and keeps handlers, ARIA and ref on the substituted element. | A rendered part has no `as`, or loses behavior or ref with `as`. | No rendered parts. |
| <a id="check-part-render"></a>`PART-RENDER` | assisted | FIX | Consumers can put a part's behavior on their own element. | [ADR-026 L35](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L35), [ADR-026 L141–156](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L141-L156) | Every rendered part accepts `render` as an element and as a function that receives props, including `ref`, and state. Passing both `as` and `render` is a type error and a runtime error. | Any rendered part lacks `render` (deterministic when no `render` prop exists), lacks one form, or accepts both props. | No rendered parts. |

`PART-RENDER` is active in 0.8.0 because ADR-026 requires `render` on every rendered part. A missing `render` is one gap on this check. It never marks the merge checks `COVERED`.

### Section 3: Prop merging

Grade the merge checks on the root and parts as they exist today. When a `render` path exists, grade it with the same criteria.

| Check | Method | Severity | Source | Intent | Pass | Gap | N/A |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-merge-handler"></a>`MERGE-HANDLER` | assisted | FIX | Consumer handlers run without breaking Primer's behavior. | [ADR-026 L161](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L161), [ADR-025 L43–46](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-025-prop-merging.md?plain=1#L43-L46) | Where both handle an event, Primer's handler runs first. If it calls `preventDefault()` the consumer's handler is skipped; `stopPropagation()` alone does not skip it. An `undefined` handler counts as absent. | A consumer handler is dropped, overwrites Primer's handler, or runs first. | The component handles no events. |
| <a id="check-merge-class"></a>`MERGE-CLASS` | assisted | NIT | Consumer classes add to Primer's styling. | [ADR-026 L162](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L162), [ADR-025 L47](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-025-prop-merging.md?plain=1#L47) | `className` is combined with Primer's class first. | A consumer `className` replaces or drops Primer's class. | No rendered element. |
| <a id="check-merge-style-attr"></a>`MERGE-STYLE-ATTR` | assisted | FIX | Consumers can override inline styles and pass DOM attributes. | [ADR-026 L162](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L162), [ADR-026 L167](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L167), [ADR-025 L48–50](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-025-prop-merging.md?plain=1#L48-L50) | `style` merges shallowly with the consumer winning. Other DOM props pass through and the consumer wins, even with `undefined`. | A consumer `style` or DOM attribute is dropped, or Primer silently wins. | No rendered element. |
| <a id="check-merge-ref"></a>`MERGE-REF` | assisted | FIX | Consumer refs reach the documented element while Primer keeps its own. | [ADR-026 L163](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L163) | Internal and consumer refs combine with `useMergedRefs` and point at the documented element. | A consumer ref is dropped, overwritten or points at a wrapper. | No rendered element. |
| <a id="check-merge-behavior"></a>`MERGE-BEHAVIOR` | assisted | FIX | Primer keeps a part's behavior when consumers pass their own props, and consumer ARIA on a custom element wins. | [ADR-026 L141](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L141), [ADR-026 L168](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L168) | Behavior props such as `disabled` keep driving Primer's guards after merging, and consumer roles and ARIA on the rendered element override Primer's. | A behavior prop stops working after merging, or Primer's supplied role or ARIA overrides the consumer's. | No supplied roles, ARIA, IDs or behavior props. |

### Section 4: State ownership and callbacks

| Check | Method | Severity | Source | Intent | Pass | Gap | N/A |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-state-callback"></a>`STATE-CALLBACK` | assisted | FIX | Consumers can tell why state changed and cancel it where allowed. | [ADR-026 L174–195](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L174-L195), [ADR-026 L37](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L37) | Each callback added after ADR-026 takes one object with the value field, `reason`, and `event` typed per reason (required when always present, omitted when never present). `cancel()` appears only on cancellable callbacks. Existing callbacks keep their signatures until the component agrees a migration path (line 176). | A callback added after ADR-026 uses positional arguments or lacks `reason`, or an existing signature changed without an agreed migration. | No consumer-observable state change. |
| <a id="check-state-owner"></a>`STATE-OWNER` | assisted | FIX | Each state value has one owner so controlled use stays predictable. | [ADR-026 L30](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L30), [ADR-026 L137](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L137), [ADR-024 L60–185](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-024-modular-ds.md?plain=1#L60-L185) | Each value supports the documented controlled and uncontrolled forms, and parts read it from context. | A controlled value is ignored or duplicated in internal state, or parts need prop drilling. | No component-owned state. |

### Section 5: Compatibility and baseline

| Check | Method | Severity | Source | Intent | Pass | Gap | N/A |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-mig-01"></a>`MIG-01` | manual | FIX | Recommended fixes keep released APIs working. | [ADR-026 L43–45](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L43-L45), [ADR-026 L124](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L124), [ADR-019 L38–47](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-019-deprecating-props.md?plain=1#L38-L47) | Every finding's fix is additive, or names a deprecation path and major version. | A fix removes or changes a released API without a migration path. | Every fix only adds new API. |
| <a id="check-type-01"></a>`TYPE-01` | deterministic | FIX | Public types compile. | [ADR-001 L16–18](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-001-typescript.md?plain=1#L16-L18) | `npx tsc --noEmit -p packages/react` exits 0. Needs `EXECUTION VERIFIED` evidence. | The type check fails. | Never. |
| <a id="check-export-01"></a>`EXPORT-01` | deterministic | FIX | Public API is reachable and internals are not. | [ADR-015 L32–45](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-015-internal-modules.md?plain=1#L32-L45) | The component is exported from a public entry and no `internal/` module is exported. | It is not exported, or an internal module is exported. | Never. |
| <a id="check-style-01"></a>`STYLE-01` | deterministic | NIT | Component styles sit in the component cascade layer. | [ADR-021 L66–70](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-021-css-layers.md?plain=1#L66-L70), [ADR-022 L28–40](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-022-css-layer-names.md?plain=1#L28-L40) | Every non-story CSS Module declares `@layer primer.components.<Name>`. | A CSS Module has no component layer. | No CSS Modules. |
| <a id="check-selector-01"></a>`SELECTOR-01` | deterministic | NIT | Consumers and tests can target the root and parts. | [ADR-023 L123–131](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-023-stable-selectors-api.md?plain=1#L123-L131) | A leaf root renders `data-component="<Name>"`; each locally defined part renders `data-component="<Name>.<Part>"`. | A required `data-component` is missing. | Every part is defined by another component. |
| <a id="check-snapshot-01"></a>`SNAPSHOT-01` | deterministic | NIT | Snapshots stay focused. | [ADR-011 L49–52](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/contributor-docs/adrs/adr-011-snapshot-tests.md?plain=1#L49-L52) | Snapshots target single elements, or there are none. | A test snapshots `container`, `baseElement`, `document.body` or `asFragment()`. | No tests. |

## Candidate checks

Candidates are graded and shown, but do not affect the score, caps or status. A candidate becomes active only in a new rubric version.

| Check | Section | Method | Severity | Source | Intent | Pass | Gap |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| <a id="check-access-01"></a>`ACCESS-01` | 5 | assisted | FIX | [ADR-026 L119](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L119), [ADR-026 L46](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L46) | Primer's default paths keep the pattern's semantics. Primer keeps its accessibility defaults, and the MAS grade shouldn't regress. | Default usage keeps the role, accessible name, keyboard support and focus behavior its pattern requires, shown by focused tests or docs. | A default path loses a required semantic. |
| <a id="check-names-defaults"></a>`NAMES-DEFAULTS` | 4 | assisted | NIT | [ADR-026 L38](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L38), [Prop naming guide](https://github.com/primer/react/blob/f9b10db58ca57c4e2822beff119dd6805093d612/.agents/skills/style-guide/docs/component-prop-naming.md) | The same prop means the same thing everywhere. The names and values come from the [prop naming guide](../../style-guide/docs/component-prop-naming.md). | Shared concepts (`size`, `variant`, `open`, `disabled`) use the names, values and defaults other components use. | A shared concept uses a different name, value set or default. |
| <a id="check-reason-vocab"></a>`REASON-VOCAB` | 4 | assisted | NIT | [ADR-026 L176](https://github.com/primer/react/blob/1fa36948c8e9c8ea6979af51b72c2f84b88895aa/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L176) | The same interaction reports the same `reason` everywhere. | Object-form callback reasons reuse shared reason names and Invoker Command names where they match. | A reason renames an existing shared reason or command. |

## Verdicts and evidence

| Verdict | Meaning | Scoring |
| :-- | :-- | :-- |
| `PASS` | Meets the pass criteria. | Full weight. |
| `GAP` | Meets the gap criteria. Has one finding. | Zero. |
| `N/A` | Meets the N/A criteria. Needs a `reason`. | Removed from the denominator. |
| `COVERED` | Fails for the same cause as another check's finding. Carries that `findingId`. Active checks only. | Zero; no extra finding or cap. |
| `NOT MEASURED` | Required evidence was not gathered. Needs a `reason`. | Unknown; produces a score range. |
| `UNRESOLVED` | Depends on a deferred ADR decision or pending human review. Needs a `reason`. | Unknown; produces a score range. |

Each row has an evidence class: `SOURCE VERIFIED`, `EXECUTION VERIFIED`, `BEHAVIOR VERIFIED`, `AGENT JUDGMENT` or `PENDING HUMAN`. A `PENDING HUMAN` row stays `UNRESOLVED` and requires `pendingHuman: true`. `TYPE-01` passes only with `EXECUTION VERIFIED`.

A missing feature is a `GAP`, never `N/A`. Use `N/A` only when the N/A column applies.

## Findings

Each finding has one owning check, one section, a reachable use case, the observed gap, an additive fix and `path:line` citations at the audited SHA.

- A reachable use case is a valid, typed consumer call or documented state. Type-rejected input does not count.
- One cause with one fix is one finding. Related checks are `COVERED`.
- Prefer additive fixes. Keep existing props, callback signatures and part names working.
- `DEFECT` findings go in `contractFindings`. They do not change the score except through section caps and the BLOCK grade cap.

## Scoring

For each section:

- Applicable weight is the sum of the section's check weights, excluding `N/A`.
- Earned weight is the sum of `PASS` weights.
- The score is `5 × earned / applicable`. `NOT MEASURED` and `UNRESOLVED` weight produces a min (counted as zero) and max (counted as full).
- A section is limited when its applicable weight is under half its full weight.
- A cap applies from the open findings the section owns:

| Open findings in section | Max score |
| :-- | :-: |
| 1 BLOCK | 3 |
| 2 BLOCKs | 2.5 |
| 3 BLOCKs | 2 |
| 4+ BLOCKs | 1 |
| 1–2 FIX or NIT | 4 |
| 3–4 FIX or NIT | 3 |
| 5+ FIX or NIT | 2 |

The overall score is `100 × Σ(applicable weight × capped section score / 5) / Σ applicable weight`. Grades: A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, F below 60. An open BLOCK caps the grade at D.

Status is `CONCLUSIVE` when every applicable check is measured and no human review is pending. Any `NOT MEASURED`, `UNRESOLVED`, limited section or pending review makes it `PROVISIONAL`. No scored section makes it `UNKNOWN`.

The sensitivity line projects the grade with every BLOCK fixed and nothing else changed.

## Check script

`script/component-api-checks.mjs` finds the component under `packages/react/src`, `src/experimental` or `src/next`, reads its parts from `Object.assign(Root, {...})`, and emits audit-shaped rows for `PART-DOCS`, `WRAPPER-SAFE`, `PART-NAMES`, `PART-AS`, `PART-RENDER`, `TYPE-01`, `EXPORT-01`, `STYLE-01`, `SELECTOR-01` and `SNAPSHOT-01`.

```sh
node script/component-api-checks.mjs Dialog --type-check
node --test script/component-api-checks.test.mjs
```

Deterministic rows are final. Assisted rows are `GAP` when the script proves a gap and `UNRESOLVED` with candidate `path:line` locations otherwise. The script adds no `findingId`; the grader adds findings for each `GAP`.

## Audit JSON

The calculator reads `{audits: [audit]}`. The report workflow takes one audit, either bare or in `{auditedSourceSha, audits: [audit]}`, where `auditedSourceSha` must equal the audit `sourceSha`. `calculateAudit(audit)` takes one audit. This section is the single definition of the shape.

```json
{
  "component": "Dialog",
  "sourceSha": "<40-character SHA>",
  "pendingHuman": false,
  "checks": [{"id": "PART-RENDER", "verdict": "GAP", "evidenceClass": "SOURCE VERIFIED", "evidence": "…", "findingId": "F1"}],
  "findings": [
    {
      "id": "F1",
      "classification": "ADR GAP",
      "severity": "FIX",
      "checkId": "PART-RENDER",
      "section": 2,
      "status": "OPEN",
      "title": "…",
      "reachableUseCase": "…",
      "observedGap": "…",
      "additiveFix": "…",
      "citations": [{"path": "packages/react/src/Dialog/Dialog.tsx", "line": "450", "sha": "<40-character SHA>"}]
    }
  ],
  "candidateChecks": [{"id": "REASON-VOCAB", "verdict": "N/A", "evidenceClass": "SOURCE VERIFIED", "evidence": "…", "reason": "…"}],
  "candidateFindings": [],
  "contractFindings": []
}
```

Rules the calculator enforces:

- Exactly one row per active check and one per candidate check.
- `N/A`, `NOT MEASURED` and `UNRESOLVED` rows have a `reason`.
- Each `GAP` and `COVERED` row has a `findingId`. Each finding has exactly one `GAP` row on its `checkId`.
- Candidate rows cannot be `COVERED`. Candidate gaps link to `candidateFindings`.
- `contractFindings` use `classification: "DEFECT"`.
- Citation `line` is a string, such as `"450"` or `"109-110"`, and `sha` equals the audit `sourceSha`.

`calculateAudit` returns `rubricVersion`, `status`, `overallScore`, `scoreRange`, `grade`, `gradeRange`, `blockCount`, `distinctTargetGaps`, `distinctDefects`, `candidates[]` (each with `method`, `severity`, `proposedWeight`), `sections[]` (with `score`, `scoreRange`, `cap`, `limited`) and `sensitivity`.

`checkReferences(rubricSha)` returns link data for every active and candidate check, keyed by ID, so reports can link rules without parsing this file. `rubricSha` is the full SHA of a commit that contains this rubric. `rubricAnchors` holds the section, classification and severity anchors; build their URLs with `rubricUrl(rubricSha, anchor)`.

```json
{
  "PART-DOCS": {
    "id": "PART-DOCS",
    "title": "…",
    "section": 1,
    "candidate": false,
    "anchor": "check-part-docs",
    "url": "https://github.com/primer/react/blob/<rubricSha>/.agents/skills/component-api-design/references/rubric.md#check-part-docs",
    "sectionUrl": "https://github.com/primer/react/blob/<rubricSha>/.agents/skills/component-api-design/references/rubric.md#section-1-parts-and-structure",
    "rule": "Each part documents the roles, ARIA relationships, and IDs it supplies, and where its props and ref go.",
    "sources": [{"doc": "ADR-026", "path": "contributor-docs/adrs/adr-026-parts-based-composition.md", "sha": "<40-character SHA>", "lines": "169-170", "url": "https://github.com/primer/react/blob/<sha>/contributor-docs/adrs/adr-026-parts-based-composition.md?plain=1#L169-L170"}]
  }
}
```

`lines` is `null` when a source has no line range.

```sh
node .agents/skills/component-api-design/references/scorecard-calculator.mjs <audit-data.json> [Component]
node --test .agents/skills/component-api-design/references/scorecard-calculator.test.mjs
```

## Recording results

Return the scorecard and audit JSON to the caller. Don't commit scorecards, audit JSON or a results ledger to the repository.

The `Component API health` gh-aw workflow runs the grader nightly. It skips components that haven't changed since the previous run, uploads one artifact per graded component, and compares each one against the previous run's artifact. Issue sync is dry run only for now. It will keep one "Component API health" tracking issue with one sub-issue per component, and each sub-issue lists its findings as a checklist.
