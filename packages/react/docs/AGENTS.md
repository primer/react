# AGENTS.md

## Components

Start with `../dist/docs/index.md`. It lists every component by import path, with links to its
topic files.

Find component docs in `../dist/docs/components/`. Docs for components in `@primer/react` live
directly in this folder. For other entrypoints:

- `@primer/react/deprecated`: `../dist/docs/deprecated/components/`
- `@primer/react/drafts`: `../dist/docs/drafts/components/`
- `@primer/react/experimental`: `../dist/docs/experimental/components/`
- `@primer/react/next`: `../dist/docs/next/components/`

Each component is a folder that contains markdown files for the topics below.
List the component's folder to see which files are available, then read only
the topics needed for the task.

| Topic         | Description                                                                    | Always present |
| :------------ | :----------------------------------------------------------------------------- | :------------- |
| `props.md`    | Lists the component's public props, their types, and descriptions              | ✅             |
| `examples.md` | Shows example usage as render functions from the component's Storybook stories | ❌             |

Read `props.md` for the component API. Read `examples.md` when you need to see how to compose the component.
`../dist/docs/index.md` lists which topics each component has.
