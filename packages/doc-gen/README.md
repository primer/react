# @primer/doc-gen

## Context

Documentation for https://primer.style/ is generated via summaries defined in `*.docs.json` files for components (e.g. [Button.docs.json](packages/react/src/Button/Button.docs.json)). This package facilitates ensuring TypeScript typings & the documentation site don't diverge.

## How to use

### Generation

As part of the [build](packages/react/script/components-json/build.ts) script for compiling the `docs.json` summaries, this `doc-gen` module is run as a pre-processor for the content. Any props marked as `derived` within their `Component.docs.json` will have their meta-data pulled & merged from it's TS source and validated using the existing JSONSchema. Errors during this phase will fail the build.

### Validation

In order to validate that the properties taken from TypeScript and the authored `.docs.json` are aligned, there is a `validate` command to run:

```bash
npx doc-gen validate ./packages/react/src/Button
```

This will display a table summary of all props found in `.docs.json` and ensure they are also present in TypeScript. Props marked `derive` are compared after their TypeScript values are merged in, matching what the build publishes.

#### Deriving Props from TS

In order to derive a prop for a component from it's TS source, use the `"derive": true` flag within the given property. The `name` is the only other required property in order to map the appropriate property. This works for root `props` and for `subcomponents[].props`, where the subcomponent `name` (e.g. `ActionList.Item`) maps to the matching static property on the exported component. A subcomponent named after another export from the same entry file (e.g. `Table` or `Table.Head` documented in `DataTable.docs.json`) maps to that export and its static properties. The incremental lint check below reports derived props that cannot be extracted, including rows with handwritten fallback metadata.

Derived types are printed as declared in the source (e.g. `typeof Group`, `React.ReactNode`), with these rules:

- Type aliases keep their name only when they're exported from a public entry point of the package. Other aliases are replaced by the type they stand for; generic aliases and aliases of a generic application like `Exclude<…>` print the resolved type. Public entry points are the `types` paths in the package.json `exports`, mapped back to source through the `outDir` and `rootDir` of `tsconfig.build.json` (or `tsconfig.json`).
- Type lookups (`Props['key']`, `keyof typeof MAP`) print the resolved type.
- A bare generic parameter, such as a polymorphic `as?: As`, prints its constraint (or its default when it has no constraint).
- A prop declared in several places (e.g. in each variant of a union) prints its declared type when every declaration matches, and the resolved type otherwise.

The description, `@default`, and `@deprecated` (which sets `deprecated: true`) come from the first local declaration with JSDoc, so docs from several declarations aren't joined. When no local declaration has JSDoc, TypeScript's docs for the prop are used, including docs inherited from a base type.

Props declared by `@primer/behaviors` and `@github/relative-time-element` can also be derived, including accessor properties. Their type aliases are expanded unless exported from a public entry point of the component's package. Authored descriptions and defaults still override the dependency metadata.

Props that only come from other third-party types such as `@types/react` are not derived, and their names are listed in `inheritedProps`. A prop that is re-declared locally on top of them (e.g. `React.HTMLProps<HTMLOptionElement> & {value: string}`) is derived from its local declaration.

#### Intentional omissions

Mark a prop declaration with `@internal` or `@private` when it is implementation plumbing and should not be documented:

```tsx
interface Props {
  label: string
  /** @internal */
  internalState?: boolean
}
```

The tags also apply to all properties declared directly within a tagged interface or type alias. Tags on the original declarations survive inheritance and `Pick`/`Omit`. Tag the original property or declaring type, not a wrapper alias around another type.

Excluded props are absent from extracted `props` and listed separately in `excludedProps`. They are also omitted from generated docs, even if a handwritten or derived docs row still exists. Lint reports that stale row for removal. `@deprecated` remains public and is not an omission tag. Do not mark public props internal just to satisfy lint.

#### Incremental lint

Run from the repository root:

```bash
npm run lint:docs
```

CI checks all docs tables, including static subcomponents and sibling exports. New findings fail the command:

- `prefer-derived`: a handwritten prop has the same extracted type and requiredness. An omitted `required` counts as optional. Set `derive: true`, remove matching fields, and retain contextual descriptions/defaults.
- `redundant-override`: an individual derived field already matches TypeScript. Remove only that field.
- `missing-docs`: an extracted public prop has no docs row. Document it or mark the actual private declaration.
- `stale-prop` / `unresolved-derived-prop`: a documented prop no longer resolves. Explicit derivation is checked per prop even if the whole table cannot be resolved. Check for outdated docs or an extraction bug before removing the row.
- `excluded-prop`: an internal/private prop is still listed in docs.
- `unresolved-component`: a table has no supported component/type mapping, or extraction yielded no props for a nonempty table.
- `missing-component`: an extracted static subcomponent has no docs table.

Type matching ignores whitespace, comments, and string-literal quote style. It does not use fuzzy similarity, assignability, alias equivalence, or reordered unions. A different authored type or requiredness remains permitted. React/DOM and other unallowlisted dependency props do not trigger missing-docs or prefer-derived checks; contextual metadata overrides remain supported.

Existing findings are recorded individually in `script/docgen-baseline.json`, so fixing one component is not a prerequisite for unrelated changes. View that backlog with `npm run lint:docs -- --report`. Resolved exceptions must be removed with `npm run lint:docs -- --prune-baseline`; this only removes entries and still fails on new findings.

`npm run lint:docs -- --update-baseline` explicitly replaces the baseline with current findings. Use it only when intentionally accepting reviewed extraction gaps, not as the routine fix for a failing check. The initial backlog includes inherited wrapper APIs, generic/overloaded component extraction gaps, helper-type tables, and wildcard documentation such as `data-*`.

#### Passthrough

For each component and subcomponent in a docs.json that derives props, `passthrough` (where props the component doesn't declare go) is derived when it isn't authored. An authored `passthrough` always wins.

- A component typed with an element as its first type argument, e.g. `PolymorphicForwardRefComponent<'a', Props>` or `<typeof TextInput, Props>`, passes through to that element.
- Otherwise the props type is searched through intersections, local aliases, interface `extends`, and generic wrappers like `Omit<…>` for another public component's props (`ButtonProps` -> `Button`) or an HTML element (`React.ComponentPropsWithoutRef<'div'>`, `React.HTMLAttributes<HTMLDivElement>`). The component's own props and `Pick<…>` don't count.
- Elements link to their MDN attributes page, and components link to `/react/<Component>`.

<table>
<tr><td>Before</td><td>After</td></tr>
<tr>
<td>

In the component's `*.docs.json`

```json
{
  "props": [
    {
      "name": "alignContent",
      "type": "'start' | 'center'",
      "default": "start",
      "description": "Content alignment for when visuals are present.",
      "required": false
    }
  ]
}
```

</td>

<td>

In the component's `*.docs.json`

```json
{
  "props": [
    {
      "name": "alignContent",
      "derive": true
    }
  ]
}
```

In the component's `*.tsx`

```tsx
interface Props {
  /**
   * Content alignment for when visuals are present.
   *
   * @default 'start'
   */
  alignContent?: 'start' | 'center'
}
```

</td>

</tr>
</table>

To override any value of a derived property, set the value within the `*.docs.json` as usual:

```json
{
  "props": [
    {
      "name": "alignContent",
      "description": "Override the default value",
      "derive": true
    }
  ]
}
```

### Auto-Fix

To make the transition easier for the migration, a `--fix` option is available:

```bash
npx doc-gen validate ./packages/react/src/Button --fix
```

For each property in the `*.docs.json`, it will:

- Write any `description`, `required`, and `default` values for that property into the TS source.
- Mark the `prop` in the `.docs.json` as _derived_
- Remove any attributes from the `.docs.json` that duplicate the values from the TS source.
