---
name: component-api-design
description: Use when designing a Primer React component API, reviewing an API-changing PR, or grading a component against ADR-026 and the component API rubric. Do not use for implementation-only changes.
---

# Primer component API design

## Choose a path

- **Design:** Read the API principles. Load the modular design spectrum or slots guidance when those topics affect the decision. Skip the audit references unless a grade is requested.
- **PR review:** Pin the base and head. Load the rubric and report only API changed by the diff.
- **Whole-component grade:** Pin the source commit. Run `node script/component-api-checks.mjs <Component> --type-check`, then follow the rubric procedure and write the scorecard from the template.

Read the component's own contract before judging it. Keep contract defects separate from ADR gaps, keep existing callback signatures, and prefer additive fixes.

The rubric owns checks and scoring. The template owns the report layout.

## References

| Reference | Load when |
| :--- | :--- |
| [API principles](../../../contributor-docs/api-design-principles.md) | Designing or reviewing composition, state ownership or compatibility. |
| [Target baseline](./references/target-baseline.md) | Tracing a check to its pinned ADR source. |
| [Rubric](./references/rubric.md) | Grading a component or an API-changing diff. |
| [Scorecard template](./references/scorecard-template.md) | Writing a whole-component scorecard. |
| [Calculator](./references/scorecard-calculator.mjs) | Validating and scoring audit JSON, and getting rule and ADR source links for a report. |
| [Check script](../../../script/component-api-checks.mjs) | Producing deterministic rows and evidence for a component. |
