---
name: component-api-design
description: Use when designing a Primer React component API, reviewing an API-changing PR, or grading a component against ADR-026 and the component API rubric. Do not use for implementation-only changes.
---

# Primer component API design

## Choose a path

- **Design:** Read [ADR-026](../../../contributor-docs/adrs/adr-026-parts-based-composition.md). Load the modular design spectrum or slots guidance when they affect the decision.
- **Grade or PR review:** Follow the rubric procedure.

## References

| Reference                                                | Load when                                                                              |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| [Rubric](./references/rubric.md)                         | Grading a component or an API-changing diff, or tracing a check to its ADR source.     |
| [Calculator](./references/scorecard-calculator.mjs)      | Validating and scoring audit JSON, and getting rule and ADR source links for a report. |
| [Check script](../../../script/component-api-checks.mjs) | Producing deterministic rows and evidence for a component.                             |
