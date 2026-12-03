# Component API compliance rubric

Grades a component against the ADR-026 composition decisions plus a few cheap baseline checks. The version is `rubricVersion` in `scorecard-calculator.mjs`, and the catalog prints it. Scores from different versions are not comparable.

## Table of contents

- [Sources](#sources), L:18
- [Grading modes](#grading-modes), L:34
- [Procedure](#procedure), L:41
- [Check catalog](#check-catalog), L:50
- [Verdicts](#verdicts), L:67
- [Findings](#findings), L:77
- [Scoring](#scoring), L:84
- [Check script](#check-script), L:88
- [Audit JSON](#audit-json), L:126
- [Recording results](#recording-results), L:158

## Sources

Each check quotes its sources. The pinned ADRs are at `825fa0b85b3e602c73cbd5c23e432a6dfc11e39e`, the merge commit of [#8821](https://github.com/primer/react/pull/8821). At run time the script finds each quote in the pinned document and links the lines it spans. A run fails when a quote is not found. ADR-024, ADR-025 and ADR-026 are `Proposed`, so the grader treats them as the target. A gap against them is an `ADR GAP` with an additive fix. A gap against the component's own docs, types or tests is a `DEFECT`.

ADR-026 defers full Base UI adoption, event handler order changes, migration of existing callbacks to the object form, `data-*` conventions, Base UI interop and rollout order (its [Deferred](https://github.com/primer/react/blob/825fa0b85b3e602c73cbd5c23e432a6dfc11e39e/contributor-docs/adrs/adr-026-parts-based-composition.md#deferred) section). Use `UNRESOLVED` only when a verdict depends on one of these. Existing callbacks keep their signatures until a component picks a migration path. `positional-callbacks` lists the `on*Change`, `onOpen` and `onClose` props whose first argument isn't one object, including value-first callbacks such as `onChange(value, event)`. These still pass `STATE-CALLBACK`, and the nightly summary shows the count and its change since the last run. The count doesn't affect scores.

Not graded:

- `STATE-ATTR`: ADR-026 defers `data-*` state attributes to the theming work.
- `MOD-01`: ADR-024's spectrum guidance is folded into `PART-01`.
- `MERGE-CONFIG`: the `MERGE-*` checks already grade ADR-025's merge order.
- `TEST-01`: CI runs the tests, so a passing run adds no API signal.
- `INTERACTION-01`: ADR-017 is a testing strategy with no API requirement.

ADR-002, 005, 006, 007, 008, 010 and 014 carry no component API requirement or are superseded.

## Grading modes

| Mode            | Scope                                                                | Output                         |
| :-------------- | :------------------------------------------------------------------- | :----------------------------- |
| Whole component | One component at a pinned commit. Every check gets one row.          | Audit JSON.                    |
| PR review       | Only the API added or changed by the diff, compared against the base. | Findings for the changed API. |

## Procedure

1. Record the component, import path, docs status and audited SHA.
2. Read the component's own contract: exports, types, `docs.json`, stories and tests. A reachable violation of that contract is a `DEFECT`.
3. Run `node script/component-api-checks.mjs <Component> --type-check`. Copy its rows into the audit. Keep deterministic verdicts as they are. Resolve each `UNRESOLVED` assisted row from the evidence it lists.
4. Grade the remaining checks from source, tests and docs, using the catalog's pass, gap and N/A criteria.
5. Give each cause one finding. When several checks fail for the same cause and share a fix, mark each `GAP` with the same `findingId`.
6. Validate the audit with the calculator. `script/component-api-report.mjs` renders the scorecard from it; don't write the scorecard by hand.

## Check catalog

`scorecard-calculator.mjs` holds every check: its section, weight, method, severity, pass, gap and N/A criteria, and sources. Run `node script/component-api-checks.mjs catalog` to print them, with each source quote resolved to its lines in the pinned ADR. Each run's artifact holds the same output as `catalog.md`.

**Method.** `deterministic`: the check script decides. `assisted`: the script gathers evidence and a reviewer decides. `manual`: a reviewer decides from source and docs.

**Rendered part.** A public subcomponent, or the root, that renders a DOM element. A root that only provides state and context is not a rendered part.

| Term                                                | Meaning                                                                                       |
| :-------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| <a id="classification-adr-gap"></a>`ADR GAP`        | The component does not yet meet ADR-026 or a baseline ADR.                                    |
| <a id="classification-contract-defect"></a>`DEFECT` | The component does not do what its own docs, types or tests promise.                          |
| <a id="severity-block"></a>`BLOCK`                  | A reachable contract defect, including a promised accessibility behavior.                     |
| <a id="severity-fix"></a>`FIX`                      | A gap a consumer hits in a documented use case.                                               |
| <a id="severity-nit"></a>`NIT`                      | A low-impact consistency or hygiene gap.                                                      |
| <a id="candidate-checks"></a>Candidate              | A check with weight 0. Graded and shown, and not scored. It gets a weight in a later version. |

## Verdicts

| Verdict        | Meaning                                                                    |
| :------------- | :------------------------------------------------------------------------- |
| `PASS`         | Meets the pass criteria.                                                   |
| `GAP`          | Meets the gap criteria. Carries a `findingId`.                             |
| `N/A`          | Meets the N/A criteria. Needs a `reason`. A missing feature is a `GAP`.    |
| `NOT MEASURED` | Required evidence was not gathered. Needs a `reason`.                      |
| `UNRESOLVED`   | Depends on a deferred ADR decision or a human call. Needs a `reason`.      |

## Findings

Each finding has one owning check, a severity, a classification, a reachable use case, the observed gap, an additive fix and `path:line` citations at the audited SHA.

- A reachable use case is a valid, typed consumer call or documented state. Type-rejected input does not count.
- Prefer additive fixes. Keep existing props, callback signatures and part names working.

## Scoring

The score is `100 × PASS weight ÷ (PASS weight + GAP weight)`. `N/A` rows are left out. `NOT MEASURED` and `UNRESOLVED` rows on scored checks are counted and shown next to the score; candidates never change the status. Status is `complete` when both counts are 0, otherwise `partial`. Each section shows the same ratio over its own checks. The letter grade is a lookup: A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, F below 60.

## Check script

`script/component-api-checks.mjs` finds the component under `packages/react/src`, `src/experimental` or `src/next`. It reads parts and per-part prop types from `@primer/doc-gen` (`parseTypeInfo` on the component's TypeScript), with `docs.json` props filling in what TypeScript doesn't declare, such as `ref` and `className`. doc-gen's `createComparisonSummary` lists props whose name, type, default, required flag or JSDoc differ between TypeScript and `docs.json`. It emits an audit-shaped row for each check it can decide or gather evidence for. A candidate is `N/A` when the script finds nothing it applies to.

The scripts import doc-gen's TypeScript source and its build, so run `npm run build --workspace @primer/doc-gen` first. `doc-gen` writes the result for every component once, and `--doc-gen` reuses it.

```sh
node script/component-api-checks.mjs doc-gen > docgen.json
node script/component-api-checks.mjs Dialog --doc-gen docgen.json --type-check
node script/component-api-checks.mjs inventory --harness harness.json
node script/component-api-checks.mjs docs-mismatches --doc-gen docgen.json
node script/component-api-checks.mjs doc-gen-vs-runtime --doc-gen docgen.json --harness harness.json
node script/component-api-checks.mjs catalog
```

`docs-mismatches` compares doc-gen's parts with `docs.json`. Each docs file describes the export named by its `name` at its `importPath`, so a deprecated or experimental docs file is compared with that version of the component. A `<Component>.<Part>` subcomponent counts for that component at the same import path. Per component, it lists parts in code but not in docs, docs entries with no part in code, and the props that differ from TypeScript. `propsByComponent` counts each component's and part's prop differences by doc-gen kind, plus how many of its props already use `derive`, highest total first. Docs files that share a component name, such as a stable and a deprecated version, count as one component, and each part keeps its file and entry point. `topPropComponents` is its first 10. A prop is inherited when it's declared under another component's docs.json directory and this component doesn't destructure it, for example Button props an `ActionMenu.Button` forwards. Inherited props are counted on their own and left out of the totals, `missingInDocs` and `PART-DOCS`. doc-gen already drops props from `@types/react` and the DOM lib. The other counts are the raw comparison, so they fall as `docs.json` and the types are aligned in code.

`doc-gen-vs-runtime` is a cross-check and changes no score. It compares doc-gen's parts with the runtime inventory and lists each disagreement for investigation. `noDocsFile` lists runtime components with parts and no docs file, which doc-gen can't see, and `unmatchedDocs` lists docs files whose export isn't in the inventory.

### Harness

Two Vitest files in `packages/react/src/__tests__/` run in the same browser environment and write one JSON report.

- `component-api-inventory.test.ts` imports the public entries (`src/index.ts`, `experimental`, `next`) and records each component's PascalCase static properties as its parts.
- `component-api-merge.test.tsx` renders each component's `Default` story, found through the `stories` field in `docs.json`, with no Storybook server, and grades the root from it. Parts are graded from a `Default (With Parts)` story (export `DefaultWithParts` with `storyName = 'Default (With Parts)'`, in the same story title) when the component has one, and from `Default` otherwise. Components don't need a new story for grading: when neither story renders a part, the `PARTS-STORY` candidate is a `GAP` whose fix is to add a `Default (With Parts)` story that composes the parts, and the part's harness checks stay `UNRESOLVED` or `NOT MEASURED`. A `Default (With Parts)` story is left out of `docs.json`. The harness runs the story's `play` function first, so a story that needs an interaction to show a part (for example, opening a dialog) should get there in `play`. It adds a consumer `className`, `style`, `onClick`, `ref`, `data-*` and `aria-*` prop to one part and asserts the result. It also swaps each part's element with `as`, checks role, accessible name and ARIA ID references, and detects a part that renders no element of its own. Set `VITE_COMPONENT_API_HARNESS` to a comma-separated list of components to limit the run.
- The nightly plan step records the deployed Storybook and the commit it was built from. The agent may inspect its DOM for assisted checks only when that commit matches the graded one. Checks that inject consumer props always run in the harness.

```sh
npx vitest run --project '@primer/react' packages/react/src/__tests__/component-api-inventory.test.ts packages/react/src/__tests__/component-api-merge.test.tsx --reporter=json --outputFile=harness.json
node script/component-api-checks.mjs ActionMenu --harness harness.json
```

With `--harness`, the script decides `SELECTOR-01`, `MERGE-CLASS`, `MERGE-STYLE-ATTR`, `MERGE-REF`, `MERGE-HANDLER`, `PART-AS`, `ACCESS-01` and the `PARTS-STORY` candidate. A row is `GAP` when any part fails, `N/A` when no part renders an element of its own, and `UNRESOLVED` when the story graded for a part does not render it. `SELECTOR-01` reads `data-component` from the rendered element, and `MERGE-CLASS` passes when the element has both Primer's class and the consumer's, in any order. Without a harness case both are `NOT MEASURED`. `MERGE-HANDLER` passes when both handlers run. The `MERGE-HANDLER-ORDER` candidate reads the order when Primer's handler calls `preventDefault()` or `stopPropagation()`, and is `NOT MEASURED` otherwise. `ACCESS-01` stays `UNRESOLVED` for the reviewer's keyboard and focus call. The root's `MERGE-REF` result decides the `ref` half of `API-01`. The inventory feeds only the `doc-gen-vs-runtime` cross-check. `EXPORT-01` reads each public entry's exports from doc-gen's TypeScript program, and `PART-DOCS` expects an entry for every part doc-gen finds, including a part reused from another component.

Regexes are limited to `WRAPPER-SAFE` (`Children.*`, `cloneElement`, `.type ===`, `useSlots`), `STYLE-01` (`@layer`), `SNAPSHOT-01` and the candidate checks.

Deterministic rows are final. Assisted rows are `GAP` when the script proves a gap and `UNRESOLVED` with evidence otherwise. The script adds no `findingId`; the grader adds findings for each `GAP`.

## Audit JSON

The grader writes one audit. The health workflow also accepts `{auditedSourceSha, audits: [audit]}`, where `auditedSourceSha` must equal the audit `sourceSha`.

```json
{
  "component": "Dialog",
  "sourceSha": "<40-character SHA>",
  "checks": [{"id": "PART-RENDER", "verdict": "GAP", "evidence": "…", "findingId": "F1"}],
  "findings": [
    {
      "id": "F1",
      "checkId": "PART-RENDER",
      "severity": "FIX",
      "classification": "ADR GAP",
      "title": "…",
      "reachableUseCase": "…",
      "observedGap": "…",
      "additiveFix": "…",
      "citations": [{"path": "packages/react/src/Dialog/Dialog.tsx", "line": "450", "sha": "<40-character SHA>"}]
    }
  ]
}
```

`validateAudit` requires one row per check, a `reason` on every row other than `PASS` and `GAP`, a finding for every `GAP` `findingId`, a `GAP` row on each finding's `checkId`, a `classification` of `ADR GAP` or `DEFECT`, and citation `sha` equal to `sourceSha`. `calculateAudit` returns `score`, `grade`, `status`, `notMeasured`, `unresolved` and per-section scores. `checkReferences(rubricSha)` returns each check's catalog URL, its first source quote as `rule`, and each source resolved to lines in the pinned ADR.

```sh
node .agents/skills/component-api-design/references/scorecard-calculator.mjs <audit.json>
node script/component-api-report.mjs <audit.json> [rubric-sha]
```

## Recording results

Return the audit JSON to the caller. Don't commit scorecards, audit JSON or a results ledger to the repository.

The `Component API health` gh-aw workflow runs the grader nightly. It skips components that haven't changed since the previous run, uploads one artifact per graded component, and compares each one against the previous run's artifact. It also uploads `component-api-inventory`, which holds `docgen.json`, `inventory.json`, `docs-mismatches.json` and `docgen-vs-runtime.json`, and adds four lines to the job summary. The naming line counts distinct part names in use and how many only one component uses; consolidation shows up as both counts falling. The docs.json line counts parts that differ between code and `docs.json`, props that differ from TypeScript, and components with parts and no docs file. The doc-gen vs runtime line counts part disagreements to investigate. The positional callbacks line counts state callbacks that still take positional arguments. The summary also includes each graded component's full report in a collapsed section. Each run's artifact also holds `catalog.md`, the check catalog the grader used.

Issue sync is dry run only. The `component-api-issue-preview` artifact holds the tracking issue and one sub-issue per component, each listing its findings as a checklist. Writing the issues is a follow-up.
