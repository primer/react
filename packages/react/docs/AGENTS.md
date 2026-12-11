# AGENTS.md

Start with `../dist/docs/index.md`. It groups the bundled component and hook docs
by import path and links to the available topics. It is not a complete list of
package exports.

## Components

Find component docs in `../dist/docs/components/`. Docs for components in `@primer/react` live
directly in this folder. For other entrypoints:

- `@primer/react/deprecated`: `../dist/docs/deprecated/components/`
- `@primer/react/drafts`: `../dist/docs/drafts/components/`
- `@primer/react/experimental`: `../dist/docs/experimental/components/`
- `@primer/react/next`: `../dist/docs/next/components/`

List the component's folder to see which topics are available, then read only
what the task needs.

| Topic               | Description                                                | Always present |
| :------------------ | :--------------------------------------------------------- | :------------- |
| `props.md`          | Lists public props, their types, and descriptions          | ✅             |
| `examples/index.md` | Lists Storybook examples, with one Markdown file per story | ❌             |

Read `props.md` for the component API. For usage examples, open
`examples/index.md` and follow only the links relevant to the task.

## Hooks

Find hook docs in `../dist/docs/hooks/`. Docs for hooks in `@primer/react` live
directly in this folder. Hooks from other entrypoints follow the same pattern as
components, for example `../dist/docs/experimental/hooks/` for
`@primer/react/experimental`.

List the hook's folder to see which topics are available, then read only what
the task needs.

| Topic               | Description                                                     | Always present |
| :------------------ | :-------------------------------------------------------------- | :------------- |
| `api.md`            | Lists parameters, the return type, and related types and fields | ✅             |
| `examples/index.md` | Lists Storybook examples, with one Markdown file per story      | ❌             |

Read `api.md` for the hook API. For usage examples, open `examples/index.md`
and follow only the links relevant to the task.
