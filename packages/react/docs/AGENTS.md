# AGENTS.md

## Exports and props

Read `../package.json`. Its `exports` map lists supported import paths and the
`types` declaration entrypoint for each. Paths in that map are relative to the
package root, not this folder.

Start at the relevant declaration entrypoint, such as `../dist/index.d.ts` for
`@primer/react`, and follow re-exports to find a component and its prop types.
Read referenced declarations as needed for inherited props, polymorphic `as`
props, and compound component parts. The declarations and their JSDoc are the
API reference; separate prop tables are not generated.

## Examples

Start with `../dist/docs/index.md`. It groups bundled Storybook examples by
import path. It is not a complete list of package exports.

Find examples for `@primer/react` in `../dist/docs/components/`. For other
entrypoints, when exported by the installed version:

- `@primer/react/deprecated`: `../dist/docs/deprecated/components/`
- `@primer/react/drafts`: `../dist/docs/drafts/components/`
- `@primer/react/experimental`: `../dist/docs/experimental/components/`
- `@primer/react/next`: `../dist/docs/next/components/`

Open the component's `examples/index.md` and follow only the links relevant to
the task. Components without bundled examples do not appear in the index.
