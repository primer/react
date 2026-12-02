# Scorecard template

Copy the block below for each whole-component grade. Copy every number from the calculator output. For PR reviews, list only findings for the changed API and leave out the grade lines.

## Table of contents

- [Template](#template), L:11
- [Writing rules](#writing-rules), L:67
- [Anchors](#anchors), L:80

## Template

```md
# <Component> component API scorecard

**Component:** <Component> · **Source:** `<40-character SHA>` · **Rubric:** 0.8.0

**Active grade:** 78.40 / 100 · C · **Status:** PROVISIONAL

**Open BLOCKs:** 0 · **Findings:** 4 · **Measured weight:** 82 / 90 · **If every BLOCK is fixed:** 78.40 · C

| Area | Score | Open findings |
| :-- | :-: | :-- |
| [1. Parts and structure](#1-parts-and-structure) | 4.00 / 5 | [F1](#f1) |
| [2. Element substitution](#2-element-substitution) | 2.67 / 5 | [F2](#f2) |
| [3. Prop merging](#3-prop-merging) | 5.00 / 5 | None |
| [4. State and shared props](#4-state-and-shared-props) | 4.00 / 5 | [F3](#f3) |
| [5. Compatibility and baseline](#5-compatibility-and-baseline) | 4.00 / 5 | [F4](#f4) |

## 1. Parts and structure

#### F1

`PART-DOCS` · ADR gap · FIX

**Gap:** `Dialog.Subtitle` is missing from `Dialog.docs.json`.

**Evidence:**
- [`Dialog/Dialog.tsx:612`](https://github.com/primer/react/blob/<40-character SHA>/packages/react/src/Dialog/Dialog.tsx#L612)

**Fix:** Add a `Dialog.Subtitle` entry with its element, ARIA and ID.

## 2. Element substitution

None.

## Candidate checks

| Check | Verdict | Note |
| :-- | :-- | :-- |
| `REASON-VOCAB` | N/A | No object-form callbacks. |

## Contract defects

None.

<details>
<summary>Check results</summary>

| Check | Verdict | Evidence | Weight |
| :-- | :-- | :-- | --: |
| `PART-01` | PASS | Title, Header, Body and Footer cover the documented layouts. `Dialog.tsx:640` | 8 / 8 |

</details>
```

## Writing rules

- Each finding has its own `#### <ID>` heading, then a line with the owning check, classification (`ADR gap`, `Contract defect` or `Candidate`) and severity.
- **Gap** and **Fix** are one or two plain sentences each. Name the part and prop, and put code names in backticks.
- **Evidence** has one bullet per location. Link each one to the audited source SHA with a line anchor (`#L10` or `#L10-L20`). The link text is the path relative to `packages/react/src` with its lines.
- If the finding covers other checks, add `**Also covers:**` and their IDs as the last line.
- Areas with no findings say `None.` and keep their heading so links resolve.
- **Measured weight** is `measuredCheckWeight / applicableCheckWeight` from the calculator.
- Use score ranges such as `3.20–4.10 / 5` when the calculator returns a range, and say which checks are unknown in the check results.
- `UNRESOLVED` and `NOT MEASURED` rows give their reason in the Evidence column.
- Keep the heading line, the `**Component:**` line, the full source SHA, and the `**Active grade:** … · **Status:** …` line exactly as shown. The report workflow validates them.
- No summary paragraph, background or recommendations section. The table and the findings are the report.

## Anchors

GitHub builds heading anchors by lowercasing, dropping punctuation other than hyphens, and replacing spaces with hyphens. `## 1. Parts and structure` becomes `#1-parts-and-structure`, and `#### F1` becomes `#f1`. Give each finding its own `#### F<n>` heading so the report card and issues can link to it. Check every link after writing the scorecard.
