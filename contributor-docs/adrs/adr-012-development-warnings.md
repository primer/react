# Development Warnings

## Status

| Stage          | State                                                                  |
| -------------- | ---------------------------------------------------------------------- |
| Status         | Accepted ✅                                                            |
| Implementation | In progress in [#9059](https://github.com/primer/react/issues/9059) 🚧 |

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

Production builds don't run development-only code by default. Since [#9097](https://github.com/primer/react/pull/9097), `__DEV__` compiles to a `process.env.NODE_ENV !== 'production'` check in the published build, so a consumer's production bundle strips it.

Components and hooks use these internal hooks for development-only warnings and checks:

| Hook                 | Use                                                                             |
| -------------------- | ------------------------------------------------------------------------------- |
| `useWarning()`       | Returns `warning(condition, message)`, which logs when `condition` is truthy    |
| `useInvariant()`     | Returns `invariant(condition, message)`, which throws when `condition` is falsy |
| `useDevMode()`       | Returns whether development-only checks should run during render                |
| `useDevOnlyEffect()` | Runs an effect only when development-only checks are on                         |

```tsx
function ExampleComponent({label}) {
  const warning = useWarning()

  warning(!label, 'Use the `label` prop to provide an accessible label for assistive technology')
}
```

Call these hooks unconditionally. `useDevOnlyEffect` always registers its effect and checks dev mode inside it, so the Hook order stays the same.

Two feature flags let consumers keep this behavior in production, for example for staff users. Both are off by default.

- `primer_react_dev_mode` turns on warnings, development-only effects and invariant throws.
- `primer_react_strict_mode` turns on invariant throws only, so throwing can roll out separately from logging.

Code outside React, such as module-level deprecation notices and `asSlot()`, can't read feature flags. Wrap it in a `__DEV__` block or use the `warning()` helper from `utils/warning`. It always stays development-only.

### Impact

- Calls to `console.warn()` in components and hooks will be replaced by `useWarning()` or gated by `useDevMode()`
- Calls to `console.warn()` outside React will be replaced by `warning()` or wrapped in a `__DEV__` block
