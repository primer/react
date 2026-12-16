# Testing

<!-- prettier-ignore-start -->
<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->
## Table of Contents

- [Strategy](#strategy)
- [Unit Tests](#unit-tests)
  - [Overview](#overview)
  - [Browser locator pilot](#browser-locator-pilot)
  - [Snapshots](#snapshots)
  - [Running Tests](#running-tests)
  - [React Server Component Tests](#react-server-component-tests)
- [Interaction Tests](#interaction-tests)
  - [As A Part Of Unit Tests](#as-a-part-of-unit-tests)
- [Visual Regression Tests](#visual-regression-tests)
  - [Prerequisites](#prerequisites)
  - [Components](#components)
    - [Visual Regression Testing](#visual-regression-testing)
    - [Accessibility Verification Testing](#accessibility-verification-testing)
- [Continuous Integration](#continuous-integration)
- [FAQ](#faq)
  - [Why am I seeing `browserType.launch: Executable doesn't exist at ../path`?](#why-am-i-seeing-browsertypelaunch-executable-doesnt-exist-at-path)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->
<!-- prettier-ignore-end -->

## Strategy

We aim to follow the behavioral testing paradigm as our testing strategy where we focus on testing the interface of the component with the given input and expected output rather than implementation details. This approach helps us think of the possible ways of how an end-user would interact with, or use, the component therefore help us cover both happy and unhappy paths.

As we heavily rely on the behavioral testing paradigm to test our components, the traditional percentage-base testing coverage is not always helpful for us to use as a metric. To measure the level of our testing coverage or in other words, the definition of "Tested" for us is more like a checklist than a number. Below are some examples that can be used as a starting point to help measure the test coverage:

- Variants of the component (I.e. default, primary, success, error)
- The states of the component (I.e. open/closed, selected, disabled)
- The look/appearance of the component
- The layouts of the component
  - Does component have a different layout on various viewports?
  - Does component have a different layout on various states?
  - Does component have a different layout on various variants?
- The behaviour of the component
  - Does component behave differently on various viewports?
  - Does component behave differently on various states?
  - Does component behave differently on various variants?
- Component API (props, events and callback)
  - Does the component have `hidden` prop `true` when it is on narrow viewport?
  - Does it trigger `afterSelect` callback function when the link item is selected?
  - Does it trigger `onClick` event when clicking outside of the dialog?
- Accessibility
  - Does [axe](https://www.deque.com/axe/) check stories for accessibility violations?

We also have extra set of functions to test common functionalities of components. They are

- BehavesAsComponent
- checkExports
- checkStoriesForAxeViolations

We make sure that every component has [these fundamental unit tests](https://github.com/primer/react/blob/main/packages/react/src/utils/testing.tsx).

## Unit Tests

### Overview

We use [Vitest](https://vitest.dev/) as our test runner to write and run our unit tests. Our preferred way of structuring tests is with `describe/it` block format and they are authored within the components's source directory with the file name of `ComponentName.test.tsx`

We predominantly use [@testing-library/react](https://testing-library.com/docs/react-testing-library/intro/)'s testing helpers such as

- [render](https://testing-library.com/docs/react-testing-library/api#render) to render components
- [userEvent](https://testing-library.com/docs/user-event/intro/) or [Event API](https://testing-library.com/docs/dom-testing-library/api-events/) to fire events and simulate user interaction on the component\*
- `screen`
- `act`

To make assertions about the elements we use [Vitest](https://vitest.dev/) and [jest-dom](https://github.com/testing-library/jest-dom).

\*: Read about the [differences between `fireEvent` and `UserEvent`](https://testing-library.com/docs/user-event/intro/#differences-from-fireevent).

### Browser locator pilot

The Button and TreeView suites pilot [Vitest Browser locators](https://vitest.dev/api/browser/locators.html) and browser-backed interactions. Component tests already run in Chromium through Vitest's Playwright provider; this pilot changes the test APIs, not the runner or browser environment.

Keep RTL for `render`, `rerender`, `unmount`, `renderHook`, cleanup, and explicit React `act` boundaries. Import browser queries and interactions from `vitest/browser`:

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

Use `expect.element` for eventual DOM assertions and `expect.poll` for eventual computed values, such as live-region messages. Keep ordinary `expect` for synchronous contracts. Prefer role and accessible-name queries, but don't change what a test asserts just to remove a DOM lookup:

- Locators resolve again when used. An expanded TreeView can make a previously unique partial name match several items. Use an exact name or scope the locator; don't hide ambiguity with `.first()`.
- DOM presence and visibility are different contracts. Button's loading announcement is checked by its exact ID and text because the spinner also contains "Loading".
- Keep intentional synthetic events for disabled-click suppression, event cancellation, and specific event payloads. Browser actions wait for actionable elements and don't expose the result of `dispatchEvent`.
- Keep the pointer-only TreeView chevron's programmatic `.click()` exception inside `act`; browser pointer focus on it emits a known focus-zone warning.
- Await browser interactions directly, without wrapping them in `act`. The browser setup leaves React's act environment to RTL instead of forcing `IS_REACT_ACT_ENVIRONMENT` on for the whole suite.
- Keep programmatic focus in `act` when testing focus redirection. Preserve fake timers and synchronous assertions after explicit timer advancement.
- Import `act` from `@testing-library/react` for manual updates, including focus, timers, hooks, and hydration. RTL scopes the act environment to that operation and restores it afterward.
- Use `.element()` for snapshots, computed styles, structural checks, or capturing a particular node before it unmounts. A locator follows current DOM state; it doesn't retain the identity of a detached node.

The pilot leaves shared helpers, Node/SSR tests, and the separate Playwright visual and accessibility suites unchanged. It doesn't require removing RTL dependencies.

### Snapshots

We are slowly moving away from using snapshots as a way to test visual changes of our components. You can read more about the decision in this [ADR](https://github.com/primer/react/blob/main/contributor-docs/adrs/adr-011-snapshot-tests.md). We are in the process of migrating our existing snapshot tests to use [Playwright](https://playwright.dev/) for visual regression testing. If you are writing a new test and you need to test the visual changes of the component, please refer to the [Visual Regression Tests](#visual-regression-tests) section.

### Running Tests

| Task                | Command                  |
| :------------------ | :----------------------- |
| Run unit tests      | `npm test`               |
| Run a specific test | `npm test ComponentName` |
| Update snapshots    | `npm test -- -u`         |

By default, Vitest fails when tests emit unexpected console output in CI. For local debugging, it is disabled unless you opt in with `VITEST_FAIL_ON_CONSOLE=true`.

### React Server Component Tests

Tests named `*.rsc.test.tsx` render components inside a React Server Component boundary using [`vitest-plugin-rsc`](https://github.com/storybookjs/vitest-plugin-rsc). They run in their own `@primer/react (rsc)` Vitest project (`packages/react/vitest.config.rsc.mts`) because the plugin needs browser mode, and they are excluded from the main browser project. Server Components require React 19, so the project has no tests when React 18 is installed and runs in the React 19 CI job.

## Interaction Tests

### As A Part Of Unit Tests

We write our unit tests from a user perspective rather than focusing on implementation details. Simulating events to test user interactions is a core part of our testing practice.

For browser-backed interactions, use locators and `userEvent` from `vitest/browser`, keeping RTL for rendering and lifecycle helpers. Follow the [browser locator pilot](#browser-locator-pilot) for examples and guidance.

## Visual Regression Tests

We use Playwright to run visual regression tests against our components along with automated accessibility checks. These tests are authored within the `e2e` directory and match the file pattern:
`*-test.ts`.

You can run these tests using Playwright locally or you can see the results of
these tests on GitHub through the CI workflow.

To get started locally, make sure to follow the [Prerequisites](#prerequisites)
section to setup your machine. You also need Storybook to be running locally
before running any tests. If you're looking for a quick overview of the commands
available, check out the table below.

| Task                                                  | Command                                         |
| :---------------------------------------------------- | :---------------------------------------------- |
| Run playwright tests                                  | `script/test-e2e`                               |
| Run a specific test                                   | `script/test-e2e TestName`                      |
| View the report from a test run                       | `npx playwright show-report .playwright/report` |
| Update snapshots                                      | `script/test-e2e --update-snapshots`            |
| Debug playwright tests                                | `npx playwright test --debug`                   |
| Run playwright with browser visible                   | `npx playwright test --headed`                  |
| Run playwright tests that match a specific tag        | `script/test-e2e --grep @tag-name`              |
| Run playwright tests that do not match a specific tag | `script/test-e2e --grep-invert @tag-name`       |

> **Note**
> The `script/test-e2e` file is a helper to run Playwright in an environment
> that mirrors CI. You can optionally run these tests natively on your machine
> using `npx playwright test` if you would like to interact or debug tests.
> However, screenshots will not match and new ones will need to be generated on
> your first test run.

> [!TIP]
> To re-generate snapshots within your pull request, add the `update snapshots` label.

### Prerequisites

To run Playwright locally, first install the dependencies of the project by
running `npm install`. Next, run the following command to install any necessary
Playwright dependencies:

```bash
npx playwright install --with-deps
```

If you would like to run Playwright in a way to mirror our CI environment (this
is particularly helpful if you are updating snapshots) you will need to install
[Docker](https://www.docker.com/) on your machine.

If you're on macOS, feel free to install [Docker
Desktop](https://www.docker.com/products/docker-desktop/) which can help you
quickly get started. Otherwise, follow the instructions for installing Docker on
your specific Operating System.

### Components

#### Visual Regression Testing

In order to run Visual Regression Tests, you will need to first run Storybook by
running `npm start` or by directly running: `STORYBOOK=true npx start-storybook -p 6006`.

After starting storybook, you can run all of the Visual Regression Tests with
the following command:

```bash
script/test-e2e --grep @vrt
```

This will run each test within an environment that mirrors what is used in CI.
You can also run Playwright locally by running:

```bash
npx playwright test --grep @vrt
```

However, screenshots will need to be generated locally for your specific
platform on the first test run.

#### Accessibility Verification Testing

We use [axe](https://www.deque.com/axe/) to run automated accessibility
checks against our components. In order to run these checks, you will need to first run Storybook by
running `npm start` or by directly running: `STORYBOOK=true npx start-storybook -p 6006`.

After starting storybook, you can run all of the Accessibility Verification
Tests with
the following command:

```bash
script/test-e2e --grep @avt
```

## Continuous Integration

All of the tests run on our continuous integration workflows.

Integration tests in `github/github-ui` are recommended for changes to React
runtime source, styles, public types, and package build inputs. Changes limited to
tests, stories, documentation, or development tooling do not need integration
checks. The recommendation workflow lists the relevant changed files in its run
summary and removes the recommendation if those changes are reverted.

The `github-ui / ci`, `github-ui / projects`, and `github-ui / vrt` statuses are
pending only when the `integration-tests: recommended` label is present, unless
an integration result or manual override already exists. Without that label,
they succeed as `Not required`, including on fork pull requests. The
`integration-tests: skipped manually` label and `.skip-integration-checks`
maintainer command still override the checks.

Unit tests are included in the `test` job, Playwright tests are included in the `avt` and `vrt` jobs of the `CI` workflow.

The results of the Playwright test run are uploaded at the end of the job and are available
to download and view locally.

CI also retains native JSON test reports for 30 days to collect timing data for
future duration-based sharding. No sharding behavior is changed by this collection.

| Workflow                | Artifact                                                           | Contents                                          |
| :---------------------- | :----------------------------------------------------------------- | :------------------------------------------------ |
| CI                      | `vitest-timings-react-18`, `vitest-timings-react-19`               | `vitest-timings.json` from Vitest's JSON reporter |
| Build Reports (VRT/AAT) | `playwright-timings-vrt-<shard>`, `playwright-timings-aat-<shard>` | `results.json` from Playwright's JSON reporter    |
| vrt (snapshot updates)  | `playwright-timings-snapshots-<shard>`                             | `results.json` from Playwright's JSON reporter    |
| Stress Tests            | `playwright-timings-stress`                                        | `results.json` from Playwright's JSON reporter    |

Download these artifacts from the workflow run's **Artifacts** section, or use
`gh run download <run-id> --pattern '*-timings-*' --dir test-timings`.
Keep each artifact in its own directory so reports from different shards or
React versions are not overwritten. Vitest reports include file `startTime` and
`endTime` timestamps and assertion `duration` values; Playwright reports include
test file names, titles, projects, and each attempt's `duration`, `status`, and
`retry` index. Durations and timestamp differences are in milliseconds. Use the
workflow run's commit and artifact name to distinguish environments and shards.
Uploads run even when tests fail, provided the test runner produced a report;
an interrupted run may not have one. Existing console, HTML/blob, and flaky-test
reports are unchanged.

If you notice that `vrt` or `avt` are failing, you can view the report of the
failing run by visiting the CI workflow, clicking into the job that has failed
and downloading the relevant report.

> **Note**
> The `vrt` job is broken up into several runners to speed up how long it takes
> to run Visual Regression Testing. Make sure to identify the job that is
> failing and download the report that matches the number of the runner.
>
> If you notice that a test is failing and the difference appears to be a very
> small distance, consider adding `animations: 'disabled'` to the `page.screenshot`
> call in the test that is failing.

## FAQ

### Why am I seeing `browserType.launch: Executable doesn't exist at ../path`?

The browser executables need to be installed so that playwright can run tests
inside chromium, firefox, etc. They can be installed by running
`npx playwright install --with-deps`
