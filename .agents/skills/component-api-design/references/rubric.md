# Component API rubric

How to grade a component. Each check's criteria, weight and ADR sources live in `scorecard-calculator.mjs`. Print them with `node script/component-api-checks.mjs catalog`. Scores from different `rubricVersion`s are not comparable.

## Table of contents

- [Procedure](#procedure), L:13
- [Judgment](#judgment), L:37
- [Terms](#terms), L:44
- [Findings](#findings), L:65
- [Audit JSON](#audit-json), L:71

## Procedure

1. Pin the audited SHA. Read the component's contract: exports, types, `docs.json`, stories and tests.
2. Run the checks:

   ```sh
   npm run build --workspace @primer/doc-gen
   VITE_COMPONENT_API_HARNESS=<Component> npx vitest run --project '@primer/react' packages/react/src/__tests__/component-api-merge.test.tsx --reporter=json --outputFile=harness.json
   node script/component-api-checks.mjs <Component> --type-check --harness harness.json
   ```

3. Copy every `PASS`, `GAP` and `N/A` row unchanged. Lint-backed rows come from the rules in `script/component-api/lint.mjs`. A location marked `suppressed` is a known violation recorded in `eslint-suppressions.json`. Settle each `UNRESOLVED` row from the evidence it lists, and grade the checks the script doesn't cover against the catalog.
4. Give each cause one finding. Checks that share a cause and fix share a `findingId`.
5. Validate and render. Don't write the scorecard by hand.

   ```sh
   node .agents/skills/component-api-design/references/scorecard-calculator.mjs <audit.json>
   node script/component-api-report.mjs <audit.json>
   ```

For a PR review, pin the base and head and report findings only for API the diff adds or changes.

When two current components share a name, the scorecard uses the existing name for the first and the `docs.json` ID for the other. Use that ID (for example, `banner_experimental`) in the workflow's `components` input, the local commands above, and the audit JSON's `component` field. The `directory` in the checks JSON identifies the source to review.

The harness grades parts from the `Default (With Parts)` story (export `DefaultWithParts`, `storyName = 'Default (With Parts)'`, left out of `docs.json`) when it exists, and from `Default` otherwise. It runs the story's `play` function first.

## Judgment

- ADR-024, ADR-025 and ADR-026 are `Proposed`. Grade against them as the target.
- Use `UNRESOLVED` only when a verdict depends on something ADR-026 defers: full Base UI adoption, handler order changes, moving callbacks to the object form, `data-*` conventions, Base UI interop or rollout order.
- A rendered part is a public subcomponent, or the root, that renders a DOM element.
- A reachable use case is a valid, typed consumer call or a documented state.

## Terms

| Term                                                | Meaning                                                                  |
| :-------------------------------------------------- | :----------------------------------------------------------------------- |
| <a id="classification-adr-gap"></a>`ADR GAP`        | The component doesn't yet meet ADR-026 or a baseline ADR.                |
| <a id="classification-contract-defect"></a>`DEFECT` | The component doesn't do what its own docs, types or tests promise.      |
| <a id="severity-block"></a>`BLOCK`                  | A reachable contract defect, including a promised accessibility behavior. |
| <a id="severity-fix"></a>`FIX`                      | A gap a consumer hits in a documented use case.                          |
| <a id="severity-nit"></a>`NIT`                      | A low-impact consistency or hygiene gap.                                 |
| <a id="candidate-checks"></a>Candidate              | A check with weight 0: graded and shown, not scored.                     |

| Verdict        | Meaning                                                                 |
| :------------- | :---------------------------------------------------------------------- |
| `PASS`         | Meets the pass criteria.                                                |
| `GAP`          | Meets the gap criteria. Carries a `findingId`.                          |
| `N/A`          | Meets the N/A criteria. Needs a `reason`. A missing feature is a `GAP`. |
| `NOT MEASURED` | Required evidence wasn't gathered. Needs a `reason`.                    |
| `UNRESOLVED`   | Depends on a deferred ADR decision or a human call. Needs a `reason`.   |

Score: `100 × PASS weight ÷ (PASS + GAP weight)`. A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, otherwise F.

## Findings

- Prefer additive fixes that keep existing props, callback signatures and part names working.
- One sentence for the title and one for the fix, with code names in backticks.
- Cite `path:line` at the audited SHA. A structure finding may cite a directory.

## Audit JSON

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
