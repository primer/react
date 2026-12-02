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
- `get_component`, `get_component_batch`, `get_component_examples`: find each
  component's folder from the index, list its contents, then read only the
  topics needed for the task. If you need examples and the `examples/`
  directory is present, open its `index.md` and follow only the relevant links.

Use these tools only for information that the package docs do not include.
