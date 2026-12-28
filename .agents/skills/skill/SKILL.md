---
name: skill
description: Use when creating, updating, reviewing, or installing agent skills. Do not use for code or documentation changes unrelated to skills.
---

# Skill

## Write

These conventions apply only to locally maintained skills, not installed external skills.

- When authoring a skill, include in its description when it should and should not be used
- Keep agent skills short and concise
- Keep skill prose under 200 lines, excluding reference tables; move additional guidance into references
- Use a `references` sub-folder in a skill when it becomes too long or needs to link out to different topics
- Links to references must be kept up-to-date as files are created, updated, or removed
- References must include a table of contents as the first section
- Each entry in the table of contents should include the section heading's line number in the reference file so agents can make targeted reads
- After creating or editing a reference, update its table of contents and verify every entry's line number against the section heading in the final formatted file
- If using a references folder, `SKILL.md` must include:
  - A references section
  - A table in this section that provides a name/link to the reference and a description for when to use it
- Use the references table to select files relevant to the current task; do not load all references by default
- Read each selected reference's table of contents first, then use its line numbers to read only the relevant sections
- Read additional sections or linked references only when needed to complete the task
- If line numbers are stale, locate the section by its heading
- Avoid duplicating information across references, instead consolidate or extract out information
- Always report contradictions in references and recommend a resolution. Obtain permission before modifying files to resolve them
- Write descriptions that identify the specific tasks that should trigger the skill. Avoid broad wording that causes it to load for unrelated work
- Test scripts bundled with a skill using Vitest. Colocate `<name>.test.<ext>` next to the script, using the script's extension (`.mjs` or `.ts`), and import `test` and `expect` from `vitest`
- The root `skills` Vitest project runs these tests in Node as part of `npm test`. Run only them with `npm test -- --run --project skills`

### Examples

#### SKILL.md

```md
---
name: skill-name
description: Information about the skill, when to use it, and how to use it
---

# Skill name

<!-- An overview of the skill -->

## References

| Name                                   | Description                                             |
| :------------------------------------- | :------------------------------------------------------ |
| [Reference](./references/reference.md) | A brief description of the reference and when to use it |
```

#### .agents/skills/<skill>/references/<reference>.md

```md
# Reference

Brief overview of the reference

## Table of Contents

- [Example](#example), L:11

<!-- ... -->

## Example
```

## Install

- Install external skills with `gh skill install` rather than copying files manually
- Use project scope and the `github-copilot` agent to install into `.agents/skills`
- Prefer an exact upstream skill path to avoid unnecessary discovery
- Use `--pin` with a tag or commit SHA when pinning a specific upstream version
- Preserve upstream content and the installer's source-tracking metadata
- Do not reformat or adapt installed external skills to the Write conventions above
- Use `--force` only when intentionally replacing an existing installation

```sh
gh skill install OWNER/REPO skills/SKILL_NAME --agent github-copilot --scope project
```
