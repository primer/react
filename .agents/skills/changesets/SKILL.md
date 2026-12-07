---
name: changesets
description: 'Use when: adding changesets to pull requests, checking changeset requirements, or preparing releases. Covers changeset file format and the release pipeline. For public Primer package semver classification, use the versioning skill.'
---

# Changesets in Primer React

This repository uses [Changesets](https://github.com/changesets/changesets) to manage versioning and changelogs. Every pull request that changes the public API or runtime behavior of a package must include a changeset file.

## What is a changeset?

A changeset is a markdown file in the `.changeset/` directory that describes:

1. **Which package** is affected (e.g., `@primer/react`)
2. **What semver bump** to apply (`patch`, `minor`, or `major`)
3. **A human-readable description** of the change (used in the changelog)

## File format

Changeset files live in `.changeset/` and have a random name with a `.md` extension. The file uses YAML frontmatter to specify the package and bump type, followed by a description:

```markdown
---
'@primer/react': patch
---

ActionMenu: Fix focus management when menu is closed with Escape key
```

The description becomes a single line item in the public changelog and release
notes, so keep it **terse**. Follow this pattern:

- Start with the component or module name followed by a colon
- Use **one or two sentences** describing WHAT changed at a high level
- Write from the consumer's perspective — focus on the consumer-facing impact
- Do **not** include implementation details, file paths, CSS selector or symbol
  names, internal rationale, or before/after explanations
- Do **not** use nested bullet lists or multi-paragraph walkthroughs. If a change
  has several distinct parts, split it into
  [separate changesets](#multiple-changesets-in-one-pr) instead

### Writing good descriptions

Aim for a description a consumer can scan in a few seconds.

**Good** — terse and consumer-facing:

```markdown
UnderlinePanels: Improve rendering performance when toggling tab icons
```

**Avoid** — verbose, implementation-focused, multi-clause:

```markdown
UnderlinePanels: Eliminate the empty-tablist frame on mount and the cascading
re-render when icons toggle. Tabs and panels are now derived in render
(previously stored in state synced via `useEffect`), the list width is kept in a
ref instead of state, and `iconsVisible` / `loadingCounters` flow to each tab
via context — combined with `React.memo(Tab)`...
```

The "Avoid" example reads like a commit message or PR body. Save that level of
detail for the pull request description; the changeset should summarize the
consumer-facing effect only.

## How to create a changeset

### Option 1: Interactive CLI

Run `npx changeset` and follow the prompts to select the package, bump type, and enter a description.

### Option 2: Manually create a file

Create a new file in `.changeset/` with a unique name (e.g., `.changeset/my-change-description.md`):

```markdown
---
'@primer/react': minor
---

Avatar: Add `square` variant for non-user avatars
```

Use lowercase kebab-case for the filename. The name is arbitrary but should be descriptive.

## Choosing the correct semver bump

For changes to public Primer packages, use the
[versioning skill](../versioning/SKILL.md) to classify the change and choose
the semver bump. It is the source of truth for the public API surface and
breaking-change rules. Do not copy its classification table here.

For changes outside its scope, follow the package's release policy or ask a
maintainer before choosing a bump.

## When a changeset is NOT needed

Skip the changeset for changes that do not affect the published package:

- Documentation-only changes (markdown files, docs site content)
- Test-only changes (adding or updating tests)
- CI/infrastructure changes (GitHub Actions, scripts, config files)
- Storybook stories that don't change component source
- Dev dependency updates
- Changes to `examples/` or `e2e/` directories

When a changeset is not needed, add the `skip changeset` label to the pull request. This bypasses the CI check that requires a changeset to be present.

## Multiple changesets in one PR

If a PR introduces multiple distinct changes, add a **separate changeset file for each**. For example, if you fix a bug in `Button` and add a new prop to `ActionMenu`, create two changeset files — one `patch` for the fix and one `minor` for the new prop.

## Release pipeline

Understanding the release pipeline helps explain why changesets are required:

1. **On PR creation**: `changeset-bot` comments on the PR indicating whether valid changesets are present. If your change requires a changeset and none is found, the bot will flag it.
2. **On merge to `main`**: The `changesets/action` GitHub Action automatically creates or updates a "Version Packages" release PR that bumps version numbers, updates `CHANGELOG.md`, and shows release notes.
3. **On merging the release PR**: The action publishes the new version to npm and creates a GitHub Release.

## Common files

- `.changeset/*.md` — Changeset files (one per change)
- `.changeset/config.json` — Changesets configuration
- `.agents/skills/versioning/SKILL.md` — Public Primer package semver and API classification
- `contributor-docs/versioning.md` — Source of truth for the versioning skill
- `contributor-docs/CONTRIBUTING.md` — Contributing guidelines including changeset instructions
