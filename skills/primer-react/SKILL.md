---
name: primer-react
description: Use when installing or using @primer/react
---

# @primer/react

From the consuming workspace, resolve the installed `@primer/react` entry point
(for Node, run `node -p 'require.resolve("@primer/react")'` from that workspace).
Walk up from the entry point to the `package.json` with `"name": "@primer/react"`.
Use that directory as the package root. Read `docs/AGENTS.md` from that root if
present, then load only the references needed for the task.

If the bundled docs do not cover the task, use the installed type declarations
or docs for the installed version. If the package is not installed, check the
lockfile or confirm the intended version before using external docs. Do not use
docs from a different version.

Prefer these local references over Primer MCP server tools that offer the same
information:

- `list_components`: read `dist/docs/index.md` from the package root for the
  list of components with bundled docs.
- `get_component`, `get_component_batch`, `get_component_examples`: find each
  component's folder from the index, list its contents, then read only the
  topics needed for the task. If you need examples and the `examples/`
  directory is present, open its `index.md` and follow only the relevant links.

Use these tools only for information that the package docs do not include and
when the results apply to the target version.
