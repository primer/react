---
name: merge-risk
description: 'Use when: assessing the merge risk of a primer/react pull request as high (a human must review) or low (safe, reversible, or no public API impact), or writing a merge-risk report or label. Uses the versioning skill. Do not use for code review of correctness or style, or for writing changesets.'
metadata:
  credits:
    skill: merge-risk
    url: 'https://github.com/warpdotdev/common-skills/blob/main/.agents/skills/merge-risk/SKILL.md'
---

# Merge risk

Decide if a pull request is **high** or **low** merge risk.

- **High:** a human must review before merge.
- **Low:** the change is safe, reversible, or does not affect a public API.

This project cares about the public API of its public packages, the reliability
of delivering those packages, the Storybook deployment, and the changesets
release. Use the `versioning` skill for public packages, public API surface, and
semver classification.

## Gather evidence

Read all of these before you decide:

- PR title, body, linked issue, and commits
- Changed files and the full diff
- Changesets in `.changeset/*.md` in the diff
- Tests, stories, and e2e files in the diff
- Screenshots, recordings, or other proof in the PR body
- Check run results, if complete. Pending checks are not evidence for or
  against

Base each finding on the evidence. Do not guess. When evidence is missing, say
so.

## Categories

Assess each category. A category with a ⚠️ verdict makes the PR **high**.

### Public API (⚠️ / ✅)

Classify with the `versioning` skill.

- ⚠️ `major` or `potentially major` that you cannot resolve
- ⚠️ New public API that we must commit to: a component, hook, export, or prop
  is added, a prop type is broadened, or a component or prop is deprecated.
  This applies to every entry point, including `experimental`
- ⚠️ A runtime `dependencies` or `peerDependencies` change in a public package
- ⚠️ A missing changeset, or a changeset bump lower than the classification
- ✅ `none` or `patch`, or a `minor` that adds no API surface (for example, a
  `data-component` attribute)

### Visibility (⚠️ / ✅)

For behavior or style changes (including fixes) in a public package.

- ⚠️ Broad: shared hooks or utilities, global styles, theming, `BaseStyles`,
  base components that many components compose (for example `Overlay`,
  `ActionList`, `Button`, `Text`), or default behavior of a widely used
  component
- ⚠️ A fix that changes behavior consumers can depend on
- ✅ Narrow: one component, one prop or variant, one edge case

### Reversibility (⚠️ / ✅)

- ✅ Behind a feature flag that defaults to `false` in
  `packages/react/src/FeatureFlags/DefaultFeatureFlags.ts`, with the flag-off
  path unchanged. Props, types, and exports cannot be flagged
- ✅ No public API impact: docs, stories, tests added, internal refactor with no
  observable change, `examples/`, private packages
- ✅ Removing an internal, non-required automation and its dedicated files is
  reversible when reverting the PR restores it without irreversible effects
- ⚠️ One-way doors: public removals or renames, data or file migrations, and
  published output changes that consumers may already rely on

### Verification (⚠️ / ✅)

Match the proof to the change. Missing proof is ⚠️.

| Change                          | Expected proof                                                                 |
| :------------------------------ | :----------------------------------------------------------------------------- |
| Bug fix                         | Regression test that fails without the fix                                     |
| Behavior or new API             | Unit tests for the behavior and its edge cases; story for new API              |
| Visual or CSS                   | VRT coverage (`e2e/`) or before and after screenshots                          |
| Accessibility                   | Tests for roles, names, focus, keyboard; AVT coverage                          |
| Feature flag                    | Tests with the flag on and off                                                 |
| Types                           | Type tests or usage that fails to compile without the change                   |
| Performance                     | Before and after measurement                                                   |
| CI, build, or release config    | Evidence the job or output still works (run link, dry run, or build output)    |

A complete check run that fails on the PR is ⚠️.

For removal of an internal, non-required automation, verify the removed scope
and that required checks, build, release, and deployment remain unaffected.
The diff and relevant completed checks may provide that evidence; do not require
the removed automation to run or a new test solely for its removal.

### Delivery reliability (⚠️ / ✅)

Changes outside public packages are low risk unless they make delivery of
public packages less reliable.

- ⚠️ Tests removed, skipped (`.skip`, `.only`, `todo`), or weakened
  (assertions removed, snapshots replaced with weaker checks), except tests
  exclusively covering an internal, non-required automation removed in the PR
- ⚠️ Required CI jobs removed, renamed, made optional, or given
  `continue-on-error`; lint or type rules disabled
- ⚠️ Changes to how published packages build: `packages/*/script/build`,
  `rolldown.config.*`, `tsconfig*.json`, `package.json#exports`, `files`, or
  build toolchain upgrades, without proof that output is unchanged
- ✅ New or stronger tests or checks

### Sensitive areas (⚠️ / ✅)

Any change to these is ⚠️. They must keep working.

- Storybook deployment: `.github/workflows/deploy_preview.yml`,
  `.github/workflows/deploy_preview_forks.yml`,
  `.github/workflows/deploy_production.yml`, `script/build-storybook`,
  `packages/*/.storybook/main.*` and build configuration
- Changesets release: `.changeset/config.json`, `.github/workflows/release.yml`,
  `.github/workflows/release_tracking.yml`,
  `.github/workflows/check_for_changeset.yml`, `release` and
  `version-packages` scripts in the root `package.json`, `@changesets/*`
  versions

Story files (`*.stories.tsx`) and `.changeset/*.md` entries are not sensitive.

## Decide

- **High** if any category is ⚠️.
- **Low** if all categories are ✅.
- When you are not sure, choose **high** and say what evidence would let you
  decide.

## Signal notes

For each ⚠️ caused by missing evidence, write one note that names the evidence
that would make the next assessment reliable. Examples:

- "Add a regression test in `Button.test.tsx` that fails without this fix."
- "Add a VRT story for the `inactive` variant."
- "Link a successful run of the changed `release.yml` job."

## Output

```md
**Merge risk: high | low**

<one sentence: the main reason>

| Category             | Verdict | Notes                    |
| :------------------- | :------ | :----------------------- |
| Public API           | ⚠️ / ✅ | <semver and surface>     |
| Visibility           | ⚠️ / ✅ | <broad or narrow>        |
| Reversibility        | ⚠️ / ✅ | <flag, two-way, one-way> |
| Verification         | ⚠️ / ✅ | <proof found or missing> |
| Delivery reliability | ⚠️ / ✅ | <findings>               |
| Sensitive areas      | ⚠️ / ✅ | <files touched>          |

### Improve the signal

- <signal note, only when evidence is missing>
```

Keep notes short. Link to files when useful. Omit "Improve the signal" when
there are no notes.
