# Development Warnings

## Status

| Stage          | State                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Status         | Accepted ✅                                                                                                                   |
| Implementation | In progress in [#9059](https://github.com/primer/react/issues/9059); `NavList` and `SegmentedControl` remain to be audited 🚧 |

## Context

There are situations where we would like to provide warnings to developers who
use `@primer/react` that something may be deprecated, unsupported, etc. Often,
these will be emitted using `console.warn()`. When using `console.warn()` by
itself, we run into a situation where code that is only meant for development
is included in production code. As a result, it would be helpful to establish
patterns around how to provide warnings to developers in order to make sure
that:

- Calls to `console.warn()` do not appear in production
- Code related to development checks, warnings, or messages are removed from
  production code

## Decision

Code that is meant for development-only warnings or checks **must** be wrapped within a
`__DEV__` block.

```tsx
function ExampleComponent() {
  if (__DEV__) {
    // This code only runs in development
  }
}
```

The intended package build replaces `__DEV__` with a `NODE_ENV` check so
development-only code can be stripped when `NODE_ENV` is set to `'production'`.
The current package build folds `__DEV__` as development, however, so published
artifacts can still retain diagnostics; fixing that build issue is separate
from this diagnostic cleanup.

> **Note**
> Do not conditionally call hooks within a `__DEV__` block. Call
> `useDevOnlyEffect` unconditionally for development-only effects; it selects
> `useEffect` in development and a no-op in production.

When a contributor would like to communicate a warning to a developer, they
should use the `warning()` helper.

```ts
warning(condition, 'This is the message that is logged when condition is truth-y')
```

This helper allows you to provide a `condition`. When the condition is truth-y
it will emit the message provided. The helper is development-only in source,
but the current package build does not reliably remove it from published
artifacts.

For development-only errors, use the `devError()` helper to preserve
`console.error()` severity. Keep `__DEV__` guards around conditions or message
construction when evaluating them has side effects or unnecessary cost.

For more complex conditions, a contributor may combine `console.warn()` with
`__DEV__` when `warning()` does not suffice.

### Impact

- Calls to `console.warn()` will be replaced by `warning()` or will be wrapped
  in a `__DEV__` block
- Development-only calls to `console.error()` may use `devError()` while
  retaining explicit guards for conditions and message construction
