---
name: component-api-design
description: Use when designing a Primer React component API, reviewing an API-changing PR, or grading a component against ADR-026 and the component API rubric. Do not use for implementation-only changes.
---

# Primer component API design

## Choose a path

- **Design:** Read [ADR-026](../../../contributor-docs/adrs/adr-026-parts-based-composition.md). Load the modular design spectrum or slots guidance when those topics affect the decision. Skip the audit references unless a grade is requested.
- **PR review:** Pin the base and head. Load the rubric and report only API changed by the diff.
- **Whole-component grade:** Pin the source commit. Run `node script/component-api-checks.mjs <Component> --type-check`, then follow the rubric procedure and write the audit JSON. `node script/component-api-report.mjs <audit.json>` renders the scorecard.
- **Several components:** Grade them one at a time in the same agent. Finish and write each audit before starting the next. Do not start background or parallel sub-agents.

Read the component's own contract before judging it. Keep contract defects separate from ADR gaps, keep existing callback signatures, and prefer additive fixes.

`scorecard-calculator.mjs` owns the checks; print them with `node script/component-api-checks.mjs catalog`. The rubric owns the procedure and scoring.

## References

| Reference                                                | Load when                                                                              |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| [Rubric](./references/rubric.md)                         | Grading a component or an API-changing diff, or tracing a check to its ADR source.     |
| [Calculator](./references/scorecard-calculator.mjs)      | Validating and scoring audit JSON, and getting rule and ADR source links for a report. |
| [Check script](../../../script/component-api-checks.mjs) | Producing deterministic rows and evidence for a component.                             |
