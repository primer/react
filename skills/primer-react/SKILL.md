---
name: primer-react
description: Use when installing or using @primer/react
---

# @primer/react

From the consuming workspace, first check `node_modules/@primer/react`, then
check the same path in ancestor directories for a hoisted install. Use the
closest installed package whose `package.json` has `"name": "@primer/react"` as
the package root. If these paths do not identify the installed package, resolve
its entry point from the workspace with
`node -p 'require.resolve("@primer/react")'` and walk up to that `package.json`.
Read `docs/AGENTS.md` from the package root if present, then load only the
references needed for the task.

If the bundled docs do not cover the task, use the installed type declarations
or docs for the installed version. If the package is not installed, check the
lockfile or confirm the intended version before using external docs. Do not use
docs from a different version.

For hooks, find the hook's folder from the same index and read `api.md` for its
parameters and return type. Open `examples/index.md` only when examples are
needed and the `examples/` directory is present.

Prefer these local references over Primer MCP server tools that offer the same
information:

- `list_components`: read `dist/docs/index.md` from the package root for the
  list of components and hooks with bundled docs.
- `get_component`, `get_component_batch`, `get_component_examples`: find each
  component's folder from the index, list its contents, then read only the
  topics needed for the task. If you need examples and the `examples/`
  directory is present, open its `index.md` and follow only the relevant links.

Use these tools only for information that the package docs do not include and
when the results apply to the target version.
