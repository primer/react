---
applyTo: '**'
---

# Keeping changesets accurate

Check the changesets against the final diff before handoff or when preparing a pull request.

- Add or update a changeset for published package changes that need a release. Match the affected package, version bump, and consumer-facing description to the final change.
- If the final diff no longer needs a release, remove any changeset added for this work and use the `skip changeset` label on the pull request.

Use the [changesets skill](../../.agents/skills/changesets/SKILL.md) for release criteria, versioning, and file format.
