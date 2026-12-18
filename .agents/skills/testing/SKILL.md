---
name: testing
description: 'Use when adding, modifying, reviewing, or debugging tests for scripts or Primer React components and hooks. Covers Node-based Vitest script tests and browser-mode component tests. Do not use for other Node/SSR tests, standalone Playwright visual or accessibility tests, or component implementation without test changes.'
---

# Testing

Test observable behavior and public contracts rather than implementation details.

Read [the testing guide](../../../contributor-docs/testing.md) for strategy,
environment setup, and commands.

## Script tests

Cover the behavior of files in `script/` directories with Vitest tests. Run them
in a Node-configured Vitest project (`environment: 'node'`), not a browser
project. Ensure the Node project's `include` patterns discover the tests and
that the root `vitest.config.mts` includes the project, so `npm test` runs them.
Exclude the tests from browser projects if their patterns would include them.

For example, `packages/react/vitest.config.mts` is the React package's Node
project, but its explicit `include` currently only lists tests in `src/__tests__`.
Extend it for script tests, or add and register a Node project if none exists for
the script directory.

Tests for scripts bundled with skills in `.agents/skills` run in the root
`skills` project. Follow the [skill conventions](../skill/SKILL.md#write) for
them.

## Component tests

Use the following conventions for Primer React component and hook tests in Vitest
browser mode. Keep other Node/SSR tests and the separate Playwright visual and
accessibility suites on the APIs available in their own environments.

## Start with RTL rendering and browser interactions

Use React Testing Library (RTL) for `render`, `rerender`, `unmount`, `renderHook`,
cleanup, and manual `act` boundaries. Use `page` and `userEvent` from
`vitest/browser` for browser queries and interactions.

```tsx
import {render} from '@testing-library/react'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {Button} from '@primer/react'

it('calls onClick', async () => {
  const onClick = vi.fn()
  render(<Button onClick={onClick}>Submit</Button>)

  const button = page.getByRole('button', {name: 'Submit', exact: true})
  await expect.element(button).toBeVisible()
  await userEvent.click(button)
  expect(onClick).toHaveBeenCalledTimes(1)
})
```

Await browser interactions directly, without wrapping them in `act`.

## Choose assertions based on when the result should be available

| Contract                                  | Assertion                                               |
| :---------------------------------------- | :------------------------------------------------------ |
| Eventual DOM state                        | `await expect.element(locator).toHaveAttribute(...)`    |
| Eventual computed value                   | `await expect.poll(() => readCurrentValue()).toBe(...)` |
| Immediate result or synchronous guarantee | `expect(value).toBe(...)`                               |

Prefer assertions on observable conditions over fixed sleeps. This lets the test
continue as soon as the expected state is available.

```tsx
// Avoid
await new Promise(resolve => setTimeout(resolve, 100))
expect(document.getElementById(announcementId)?.textContent).toBe('Loading')

// Prefer
await expect.poll(() => document.getElementById(announcementId)?.textContent).toBe('Loading')
```

Read the current value inside the polling callback so each attempt checks the
latest state.

Use ordinary `expect` when the result must be available immediately, such as
after synchronous focus redirection, event cancellation, or explicit timer
advancement. Retrying these assertions can hide a regression.

When testing timed behavior, keep fake timers and advance them explicitly inside
RTL's `act`. Assert the state at the required boundaries, including before the
deadline when relevant, so the test verifies when the change occurs rather than
only that it eventually occurs.

## Use RTL's act for manual React updates

Import `act` from `@testing-library/react`, not `react`. Use it for manual updates
that can trigger React work, including programmatic focus, timer advancement,
hook updates, and hydration.

```tsx
import {act} from '@testing-library/react'

const button = page.getByRole('button', {name: 'Submit', exact: true})
act(() => {
  button.element().focus()
})
expect(button.element()).toHaveFocus()
```

RTL scopes the React act environment to the operation. When an act warning
occurs, check that manual updates use RTL's `act` and browser interactions are
awaited directly. Keep that scoped behavior rather than changing
`IS_REACT_ACT_ENVIRONMENT` globally or suppressing the warning.

## Use locators for current DOM state

Prefer role and accessible-name queries. A locator resolves again each time it
is used, so it must stay unambiguous after interactions. For example, expanding a
tree can make a partial name match both a parent and its descendants. Use an
exact accessible name or scope the query to the intended region.

Prefer an exact accessible name or a scoped query over `.first()`. This keeps the
test tied to the intended element when the DOM changes. Use positional selection
when position is part of the behavior being tested.

Use `.element()` when the assertion needs a DOM node, such as for computed
styles, structural relationships, existing snapshots, or node identity. Capture
the node before removal when checking that a particular node was detached:

```tsx
const {rerender} = render(<Button>Submit</Button>)
const originalButton = page.getByRole('button', {name: 'Submit', exact: true}).element()

rerender(<></>)
expect(originalButton).not.toBeInTheDocument()
```

## Assert presence and visibility separately

DOM presence and visibility describe different behavior. Assert removal when a node
must be removed, and visibility when it may remain mounted but hidden.
Role queries normally exclude inaccessible elements, so a missing role match
alone doesn't prove that a hidden node was removed.

For accessibility relationships, check the actual ID reference and the referenced
node's content. A generic text match can select the wrong node, such as a
spinner's "Loading" text instead of the live-region announcement. Precise DOM
access is appropriate when testing that relationship.

## Keep intentional low-level event tests

Use browser interactions for user behavior, but keep synthetic events when
testing disabled-click suppression, event cancellation, or a specific event
payload. Browser actions wait for actionable elements and don't expose the
boolean result of `dispatchEvent`.

If a browser action unexpectedly fails because an element cannot be interacted
with, investigate its visibility, enabled state, and other interaction
requirements before choosing a synthetic event.
