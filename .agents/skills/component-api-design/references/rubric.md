# Component API compliance rubric

**Version 0.8.0.** Grades a component against the ADR-026 composition decisions plus a few cheap baseline checks. Scores from earlier versions are not comparable.

## Table of contents

- [Grading modes](#grading-modes), L:21
- [Procedure](#procedure), L:28
- [Sections and weights](#sections-and-weights), L:38
- [Check catalog](#check-catalog), L:50
- [Candidate checks](#candidate-checks), L:106
- [Verdicts and evidence](#verdicts-and-evidence), L:116
- [Findings](#findings), L:131
- [Scoring](#scoring), L:140
- [Check script](#check-script), L:166
- [Audit JSON](#audit-json), L:177
- [Recording results](#recording-results), L:228

The [target baseline](./target-baseline.md) pins each source and maps it to a check.

## Grading modes

| Mode            | Scope                                                                            | Output                                    |
| :-------------- | :------------------------------------------------------------------------------- | :---------------------------------------- |
| Whole component | One component at a pinned commit. Every active and candidate check gets one row. | Scorecard, audit JSON, calculator result. |
| PR review       | Only the API added or changed by the diff, compared against the base.            | Findings for the changed API. No grade.   |

## Procedure

1. Record the component, import path, docs status and audited SHA.
2. Read the component's own contract: exports, types, `docs.json`, stories and tests. A reachable violation of that contract is a `DEFECT`, recorded in `contractFindings`.
3. Run `node script/component-api-checks.mjs <Component> --type-check`. Copy its rows into the audit. Keep deterministic verdicts as they are. Resolve each `UNRESOLVED` assisted row from the evidence it lists.
4. Grade the remaining checks from source, tests and docs. Use the pass and gap criteria below exactly.
5. Give each `GAP` one finding. Use `COVERED` only when a second check fails for the same cause and shares the fix.
6. Run the calculator on the audit JSON. Copy its numbers into the scorecard; never compute them by hand.
7. Check every `path:line` citation against the audited SHA.

## Sections and weights

| Section                          | Weight | Checks                                                                                      |
| :------------------------------- | -----: | :------------------------------------------------------------------------------------------ |
| 1. Parts and structure           |     27 | `PART-01` 9, `PART-DOCS` 9, `WRAPPER-SAFE` 5, `PART-NAMES` 4                                |
| 2. Element substitution          |     15 | `PART-AS` 8, `PART-RENDER` 7                                                                |
| 3. Prop merging                  |     27 | `MERGE-HANDLER` 7, `MERGE-CLASS` 4, `MERGE-STYLE-ATTR` 5, `MERGE-REF` 6, `MERGE-BEHAVIOR` 5 |
| 4. State ownership and callbacks |     18 | `STATE-CALLBACK` 10, `STATE-OWNER` 8                                                        |
| 5. Compatibility and baseline    |     13 | `MIG-01` 5, `TYPE-01` 2, `EXPORT-01` 2, `STYLE-01` 2, `SELECTOR-01` 1, `SNAPSHOT-01` 1      |

Sections 1 to 4 and `MIG-01` grade what ADR-026 decides. The rest of section 5 holds the default extras: cheap, deterministic checks from baseline ADRs, weighted low so they cannot outweigh the ADR checks. Checks that ADR-026 does not decide, such as accessibility and shared prop names, are candidates.

## Check catalog

**Method.** `deterministic`: the check script decides the verdict. `assisted`: the script or a search gathers evidence and a reviewer decides. `manual`: a reviewer decides from source and docs.

**Severity.** A gap against ADR-026 or a baseline ADR is an `ADR GAP` at the listed severity. `BLOCK` is reserved for a reachable `DEFECT` against the component's own contract, including an accessibility behavior its docs or tests promise.

**Rendered part.** A public subcomponent, or the root, that renders a DOM element. A root that only provides state and context is not a rendered part.

### Section 1: Parts and structure

| Check          | Method        | Severity | Intent                                                                                                        | Pass                                                                                                                                                                                                                                                                 | Gap                                                                                            | N/A                                                                       |
| :------------- | :------------ | :------- | :------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------ |
| `PART-01`      | assisted      | FIX      | Consumers can rearrange, wrap, extract or omit regions without forking the component (ADR-026 line 28).       | Every documented composition use case (trigger, title, close button, item) has a public part, and a state-only root takes no `as`, `render` or DOM `ref`.                                                                                                            | A documented use case needs a region that has no part, or a state-only root accepts DOM props. | A leaf whose only composition need is element substitution, or a utility. |
| `PART-DOCS`    | assisted      | FIX      | Consumers know what each part renders and what a custom target must provide (ADR-026 lines 110–117, 169–170). | Each public part is in `docs.json` and its docs state the default element, where props and ref go, what `as` and `render` accept, the roles, ARIA and IDs it supplies, and whether the root only provides state. Documentation of supplied ARIA is graded here only. | A public part is missing from `docs.json` (deterministic), or a listed item is undocumented.   | Never. A leaf documents its root.                                         |
| `WRAPPER-SAFE` | assisted      | FIX      | Parts keep working when a consumer wraps them or moves them into their own component (ADR-026 line 30).       | No `Children` traversal, `cloneElement`, element-type check or slot lookup, or each one is required by behavior or semantics and documented.                                                                                                                         | An undocumented parent-child lookup breaks when a part is wrapped.                             | No parts and no children handling.                                        |
| `PART-NAMES`   | deterministic | NIT      | Part names converge on the ADR-026 appendix (lines 322–326).                                                  | No graded rename is pending.                                                                                                                                                                                                                                         | A graded old name exists without its new name.                                                 | The component has no parts.                                               |

### Section 2: Element substitution

| Check         | Method   | Severity | Intent                                                                                 | Pass                                                                                                                                                                                      | Gap                                                                                                                   | N/A                |
| :------------ | :------- | :------- | :------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :----------------- |
| `PART-AS`     | assisted | FIX      | Consumers can change a part's element and keep its behavior and ref (ADR-026 line 35). | Every rendered part accepts `as`, or restricts it to elements its semantics allow, and keeps handlers, ARIA and ref on the substituted element.                                           | A rendered part has no `as`, or loses behavior or ref with `as`.                                                      | No rendered parts. |
| `PART-RENDER` | assisted | FIX      | Consumers can put a part's behavior on their own element (ADR-026 lines 35, 141–156).  | Every rendered part accepts `render` as an element and as a function that receives props, including `ref`, and state. Passing both `as` and `render` is a type error and a runtime error. | Any rendered part lacks `render` (deterministic when no `render` prop exists), lacks one form, or accepts both props. | No rendered parts. |

`PART-RENDER` is active in 0.8.0 because ADR-026 requires `render` on every rendered part. A missing `render` is one gap on this check. It never marks the merge checks `COVERED`.

### Section 3: Prop merging

Grade the merge checks on the root and parts as they exist today. When a `render` path exists, grade it with the same criteria.

| Check              | Method   | Severity | Intent                                                                                                                                   | Pass                                                                                                                                                                                                            | Gap                                                                                                      | N/A                                             |
| :----------------- | :------- | :------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- | :---------------------------------------------- |
| `MERGE-HANDLER`    | assisted | FIX      | Consumer handlers run without breaking Primer's behavior (ADR-025; ADR-026 line 161).                                                    | Where both handle an event, Primer's handler runs first. If it calls `preventDefault()` the consumer's handler is skipped; `stopPropagation()` alone does not skip it. An `undefined` handler counts as absent. | A consumer handler is dropped, overwrites Primer's handler, or runs first.                               | The component handles no events.                |
| `MERGE-CLASS`      | assisted | NIT      | Consumer classes add to Primer's styling (ADR-026 line 162).                                                                             | `className` is combined with Primer's class first.                                                                                                                                                              | A consumer `className` replaces or drops Primer's class.                                                 | No rendered element.                            |
| `MERGE-STYLE-ATTR` | assisted | FIX      | Consumers can override inline styles and pass DOM attributes (ADR-026 lines 162, 167).                                                   | `style` merges shallowly with the consumer winning. Other DOM props pass through and the consumer wins, even with `undefined`.                                                                                  | A consumer `style` or DOM attribute is dropped, or Primer silently wins.                                 | No rendered element.                            |
| `MERGE-REF`        | assisted | FIX      | Consumer refs reach the documented element while Primer keeps its own (ADR-026 line 163).                                                | Internal and consumer refs combine with `useMergedRefs` and point at the documented element.                                                                                                                    | A consumer ref is dropped, overwritten or points at a wrapper.                                           | No rendered element.                            |
| `MERGE-BEHAVIOR`   | assisted | FIX      | Primer keeps a part's behavior when consumers pass their own props, and consumer ARIA on a custom element wins (ADR-026 lines 141, 168). | Behavior props such as `disabled` keep driving Primer's guards after merging, and consumer roles and ARIA on the rendered element override Primer's.                                                            | A behavior prop stops working after merging, or Primer's supplied role or ARIA overrides the consumer's. | No supplied roles, ARIA, IDs or behavior props. |

### Section 4: State ownership and callbacks

| Check            | Method   | Severity | Intent                                                                                                       | Pass                                                                                                                                                                                                                                                                                                                           | Gap                                                                                                                                       | N/A                                  |
| :--------------- | :------- | :------- | :----------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------- |
| `STATE-CALLBACK` | assisted | FIX      | Consumers can tell why state changed and cancel it where allowed (ADR-026 lines 37, 174–195).                | Each callback added after ADR-026 takes one object with the value field, `reason`, and `event` typed per reason (required when always present, omitted when never present). `cancel()` appears only on cancellable callbacks. Existing callbacks keep their signatures until the component agrees a migration path (line 176). | A callback added after ADR-026 uses positional arguments or lacks `reason`, or an existing signature changed without an agreed migration. | No consumer-observable state change. |
| `STATE-OWNER`    | assisted | FIX      | Each state value has one owner so controlled use stays predictable (ADR-024 lines 60–185; ADR-026 line 137). | Each value supports the documented controlled and uncontrolled forms, and parts read it from context.                                                                                                                                                                                                                          | A controlled value is ignored or duplicated in internal state, or parts need prop drilling.                                               | No component-owned state.            |

### Section 5: Compatibility and baseline

| Check         | Method        | Severity | Intent                                                                            | Pass                                                                                                               | Gap                                                                             | N/A                                         |
| :------------ | :------------ | :------- | :-------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ | :------------------------------------------ |
| `MIG-01`      | manual        | FIX      | Recommended fixes keep released APIs working (ADR-026 lines 43–45, 124; ADR-019). | Every finding's fix is additive, or names a deprecation path and major version.                                    | A fix removes or changes a released API without a migration path.               | Every fix only adds new API.                |
| `TYPE-01`     | deterministic | FIX      | Public types compile (ADR-001).                                                   | `npx tsc --noEmit -p packages/react` exits 0. Needs `EXECUTION VERIFIED` evidence.                                 | The type check fails.                                                           | Never.                                      |
| `EXPORT-01`   | deterministic | FIX      | Public API is reachable and internals are not (ADR-015).                          | The component is exported from a public entry and no `internal/` module is exported.                               | It is not exported, or an internal module is exported.                          | Never.                                      |
| `STYLE-01`    | deterministic | NIT      | Component styles sit in the component cascade layer (ADR-021, ADR-022).           | Every non-story CSS Module declares `@layer primer.components.<Name>`.                                             | A CSS Module has no component layer.                                            | No CSS Modules.                             |
| `SELECTOR-01` | deterministic | NIT      | Consumers and tests can target the root and parts (ADR-023).                      | A leaf root renders `data-component="<Name>"`; each locally defined part renders `data-component="<Name>.<Part>"`. | A required `data-component` is missing.                                         | Every part is defined by another component. |
| `SNAPSHOT-01` | deterministic | NIT      | Snapshots stay focused (ADR-011).                                                 | Snapshots target single elements, or there are none.                                                               | A test snapshots `container`, `baseElement`, `document.body` or `asFragment()`. | No tests.                                   |

## Candidate checks

Candidates are graded and shown, but do not affect the score, caps or status. A candidate becomes active only in a new rubric version.

| Check            | Section | Method   | Severity | Intent                                                                                                                                                                                           | Pass                                                                                                                                     | Gap                                                           |
| :--------------- | :------ | :------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| `ACCESS-01`      | 5       | assisted | FIX      | Primer's default paths keep the pattern's semantics. ADR-026 lines 46 and 119 keep Primer's accessibility defaults and check regressions through the MAS grade and assistive technology testing. | Default usage keeps the role, accessible name, keyboard support and focus behavior its pattern requires, shown by focused tests or docs. | A default path loses a required semantic.                     |
| `NAMES-DEFAULTS` | 4       | assisted | NIT      | The same prop means the same thing everywhere. ADR-026 line 38 states the goal. The names and values come from the [prop naming guide](../../style-guide/docs/component-prop-naming.md).         | Shared concepts (`size`, `variant`, `open`, `disabled`) use the names, values and defaults other components use.                         | A shared concept uses a different name, value set or default. |
| `REASON-VOCAB`   | 4       | assisted | NIT      | The same interaction reports the same `reason` everywhere (ADR-026 line 176).                                                                                                                    | Object-form callback reasons reuse shared reason names and Invoker Command names where they match.                                       | A reason renames an existing shared reason or command.        |

## Verdicts and evidence

| Verdict        | Meaning                                                                                            | Scoring                          |
| :------------- | :------------------------------------------------------------------------------------------------- | :------------------------------- |
| `PASS`         | Meets the pass criteria.                                                                           | Full weight.                     |
| `GAP`          | Meets the gap criteria. Has one finding.                                                           | Zero.                            |
| `N/A`          | Meets the N/A criteria. Needs a `reason`.                                                          | Removed from the denominator.    |
| `COVERED`      | Fails for the same cause as another check's finding. Carries that `findingId`. Active checks only. | Zero; no extra finding or cap.   |
| `NOT MEASURED` | Required evidence was not gathered. Needs a `reason`.                                              | Unknown; produces a score range. |
| `UNRESOLVED`   | Depends on a deferred ADR decision or pending human review. Needs a `reason`.                      | Unknown; produces a score range. |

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
| :----------------------- | :-------: |
| 1 BLOCK                  |     3     |
| 2 BLOCKs                 |    2.5    |
| 3 BLOCKs                 |     2     |
| 4+ BLOCKs                |     1     |
| 1–2 FIX or NIT           |     4     |
| 3–4 FIX or NIT           |     3     |
| 5+ FIX or NIT            |     2     |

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
  "checks": [
    {"id": "PART-RENDER", "verdict": "GAP", "evidenceClass": "SOURCE VERIFIED", "evidence": "…", "findingId": "F1"}
  ],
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
  "candidateChecks": [
    {"id": "REASON-VOCAB", "verdict": "N/A", "evidenceClass": "SOURCE VERIFIED", "evidence": "…", "reason": "…"}
  ],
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

```sh
node .agents/skills/component-api-design/references/scorecard-calculator.mjs <audit-data.json> [Component]
node --test .agents/skills/component-api-design/references/scorecard-calculator.test.mjs
```

## Recording results

Return the scorecard and audit JSON to the caller. Don't commit scorecards, audit JSON or a results ledger to the repository.

The `Component API health` gh-aw workflow runs the grader and defaults to a dry run. A live run keeps one "Component API health" tracking issue with one sub-issue per component. Each component sub-issue lists its findings as a checklist. Run details go in the run artifact and in issue artifacts on the component sub-issue.
