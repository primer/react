---
name: primer-react
description: Use when installing or using @primer/react
---

# @primer/react

Read `node_modules/@primer/react/docs/AGENTS.md` in the current project,
then load only the references needed for the task. The installed package docs
are the source of truth for its version. Do not use docs from a different version.

Prefer these local references over Primer MCP server tools that offer the same
information:

- `list_components`: read `node_modules/@primer/react/dist/docs/index.md`
- `get_component`, `get_component_batch`: read each component's `props.md`
- `get_component_examples`: read each component's `examples.md`

Use these tools only for information that the package docs do not include.
