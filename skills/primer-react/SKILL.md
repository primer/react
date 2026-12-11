---
name: primer-react
description: Use when installing @primer/react, finding its exported components, or looking up component props and usage. Do not use for other Primer packages.
---

# @primer/react

From the consuming workspace, first check `node_modules/@primer/react`, then
check the same path in ancestor directories for a hoisted install. Use the
closest installed package whose `package.json` has `"name": "@primer/react"` as
the package root. If these paths do not identify the installed package, resolve
its entry point from the workspace with
`node -p 'require.resolve("@primer/react")'` and walk up to that `package.json`.
All paths below are relative to that package root. Read only the declarations
and examples needed for the task.

## Exports and props

Read `package.json` first. Its `exports` map identifies the supported import
paths and their `types` entrypoints. Typical declaration paths are:

| Import path                  | Type declarations              |
| :--------------------------- | :----------------------------- |
| `@primer/react`              | `dist/index.d.ts`              |
| `@primer/react/deprecated`   | `dist/deprecated/index.d.ts`   |
| `@primer/react/experimental` | `dist/experimental/index.d.ts` |
| `@primer/react/next`         | `dist/next/index.d.ts`         |

Use the installed `package.json` as the authority; entrypoints can differ by
version. Read the relevant declaration entrypoint to find exported components
and types, then follow its re-exports to the component's `.d.ts` file. Follow
referenced types as needed for inherited props, unions, polymorphic `as` props,
and compound component parts. Do not assume every component exports a type
named `<Component>Props` or that every internal declaration is publicly exported.

Use these declarations, including their JSDoc, for prop names, types, and
documented defaults or deprecations. Do not infer runtime defaults from optional
types. There is no need to generate or read a separate props table.

## Examples and additional guidance

Read `docs/AGENTS.md` if present for bundled examples. `dist/docs/index.md`
indexes examples, not all package exports. Follow only the relevant component's
`examples/index.md` links. Older versions may also bundle prop tables; prefer
the installed declarations for API details.

If the package is not installed, check the lockfile or confirm the intended
version before using external docs. Do not use docs from a different version.

Prefer these local references over Primer MCP server tools that offer the same
information:

- `list_components`: inspect the declaration entrypoints identified by the
  installed package's `exports` map.
- `get_component`, `get_component_batch`: follow the relevant component and
  type re-exports in those declarations.
- `get_component_examples`: use the bundled examples index when present.

Use these tools only for information that the package docs do not include and
when the results apply to the target version.
