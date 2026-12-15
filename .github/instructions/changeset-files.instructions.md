---
applyTo: '.changeset/**/*.md'
---

# Changeset file authoring and review

Use the [changesets skill](../../.agents/skills/changesets/SKILL.md) for frontmatter
and description format. Use the
[versioning skill](../../.agents/skills/versioning/SKILL.md) to classify public
Primer package changes.

Check the package name, bump type, and description against the final diff.
Describe the consumer-facing change in one or two terse sentences, starting with
the component or module name. Keep implementation details out of release notes.

Keep the global [changeset policy](./changesets.instructions.md) in effect when
source changes require a new or revised changeset.
