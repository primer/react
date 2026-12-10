# Interaction testing (revisited)

## Status

| Stage          | State       |
| -------------- | ----------- |
| Status         | Accepted ✅ |
| Implementation | Adopted ✅  |

## Context

> **Note**
> This ADR supersedes [`ADR 008`](./adr-008-interaction-tests.md)

> **Note**
> The Playwright-for-component-interactions approach documented below was adopted at the time, but is no longer current. Component interaction tests now use Vitest browser mode; Playwright remains in use for visual regression tests and automated accessibility checks. The older tracker, [github/primer#4891](https://github.com/github/primer/issues/4891), was closed as not planned after the approach changed. See [Testing](../testing.md) for current guidance.

At the time of this ADR, tests used a combination of Jest and Playwright. Jest
was typically used for unit and integration tests, and Playwright for visual
regression tests against Storybook.

[`ADR 008`](./adr-008-interaction-tests.md) proposed Storybook's [`play`
functions](https://storybook.js.org/docs/react/writing-stories/play-function)
for tests based on user interactions. This ADR revisited that decision.

## Decision

At the time, the decision was to use Playwright to visit a Storybook story and
interact with the component directly. This allowed integration with visual
regression testing and automated accessibility testing (through axe). The
decision recommended using [Playwright actions](https://playwright.dev/docs/input)
for those interactions.

### Impact

The impact of this decision was minimal at the time: there was one example of
interaction stories, `UnderlineNav.interactions.stories.tsx`, with corresponding
Playwright tests.
