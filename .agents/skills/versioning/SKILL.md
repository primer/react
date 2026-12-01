---
name: versioning
description: 'Use when: classifying a change to a public Primer React package as patch, minor, or major, deciding whether a change is breaking, or identifying the public API surface a diff touches. Used by the merge-risk skill. Do not use for changeset file format or release mechanics (use the changesets skill).'
---

# Versioning

Classify a change to a public package by its semver impact. Source of truth:
`contributor-docs/versioning.md`. Keep this skill in sync with it.

## Public packages

A package is public when its `packages/*/package.json` has no `"private": true`.
Check at runtime. Current public packages:

| Package                | Path                    |
| :--------------------- | :---------------------- |
| `@primer/react`        | `packages/react`        |
| `@primer/styled-react` | `packages/styled-react` |
| `@primer/mcp`          | `packages/mcp`          |
| `@primer/react-canvas` | `packages/canvas`       |

Changes outside public packages (docs, `e2e/`, `examples/`, scripts, CI, and
private packages) have no semver impact unless they change files shipped by a
public package. Trace private build dependencies and other indirect inputs to
public package output before deciding there is no semver impact.

## Public API surface

A change is public when a consumer can observe it. For `@primer/react`:

- Exports from entry points in `package.json#exports` (`.`, `./experimental`,
  `./deprecated`, `./next`, `./test-helpers`, `./generated/*.json`)
- Component props, prop types, defaults, and event handler types
- Rendered DOM: element types, the element props spread onto, landmark roles,
  `data-component` attributes, `display` of `children` containers
- CSS custom properties documented as public, or Primer Primitives tokens
- Runtime `dependencies` and `peerDependencies`, `exports`, `engines`

Not public: files not reachable from an entry point, tests, component-level CSS
custom properties that are not documented as public, and internal class names.
Source files are not automatically public, but changes to them can affect
generated public output. For example, `@primer/react` builds its CSS with the
private `postcss-preset-primer` workspace, and its `generated/components.json`
export includes metadata from `*.docs.json` files and source from component
stories. Assess the changed public output rather than excluding these inputs by
file type; presentation-only changes with no effect on public output have no
semver impact.

## Changes

| Category      | Type of change                                                | Bump              |
| :------------ | :------------------------------------------------------------ | :---------------- |
| Component     | A component is added                                          | minor             |
|               | A component is deprecated                                     | minor             |
|               | A component is removed                                        | major             |
| Props         | A prop is added                                               | minor             |
|               | The type of a prop is broadened                               | minor             |
|               | The type of a prop is narrowed                                | major             |
|               | A prop is deprecated                                          | minor             |
|               | A prop is removed                                             | major             |
|               | The element onto which props are spread is changed            | potentially major |
|               | The element type in an event handler becomes broader          | major             |
| Package       | A dependency is added                                         | minor             |
|               | A dependency is removed (no public API impact)                | minor             |
|               | A dependency is removed (public API impact)                   | major             |
|               | A dependency is raised to a newer minor or patch version      | minor             |
|               | A dependency is raised to a newer major version               | major             |
| CSS           | The `display` of the container of `children` is changed       | potentially major |
|               | A component changes its usage of a CSS custom property        | potentially major |
| Accessibility | A component includes a landmark role                          | potentially major |
|               | A component no longer includes a landmark role                | potentially major |
| Data attrs    | A `data-component` attribute is added                         | minor             |
|               | A `data-component` value is renamed                           | major             |
|               | A `data-component` attribute is removed                       | major             |
|               | The DOM element an attribute is applied to changes            | minor             |
|               | Attributes, parents, or children of the element change        | patch or minor    |
| Behavior      | A backwards compatible bug fix                                | patch             |
|               | An internal refactor with no observable change                | none or patch     |

## Classify a change

1. Find the public package(s) the change touches, including packages whose
   shipped output is affected by private dependencies or other indirect inputs.
   If no public package's shipped output is affected, the result is `none`.
2. For each changed public surface, find the matching row in [Changes](#changes).
3. For a `potentially major` row, or a change to a type, read the matching
   section in the [change reference](./references/change-reference.md) and
   decide. If the evidence is not sufficient to decide, keep
   `potentially major` and say what is missing.
4. The result is the highest bump across all rows.
5. Compare with the bump in the PR's `.changeset/*.md` files. Report a mismatch.

Rules:

- Semver impact does not change for pre-1.0 packages. A breaking change is still
  breaking.
- A change behind a feature flag that defaults to `false` does not change the
  default behavior. Types, props, and exports cannot be flagged; classify them
  as normal.
- A bug fix that changes behavior a consumer can depend on may be breaking.
  Say so when the fixed behavior was long-standing or documented.

## Output

```md
**Semver:** none | patch | minor | major | potentially major

- <package>: <row from the Changes table> (<file link>)
- Changeset: <matches | missing | not needed | mismatch: expected X, found Y>
```

## References

| Name                                                 | Description                                                                      |
| :--------------------------------------------------- | :------------------------------------------------------------------------------- |
| [Change reference](./references/change-reference.md) | Examples and decision rules for each `potentially major` and type-related change |
