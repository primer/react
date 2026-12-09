# Primer React Copilot Instructions

`packages/react` ships `@primer/react`. Component source lives in `packages/react/src`, repository tooling in `script`, and contributor guidance in `contributor-docs`.

## Shared authoring and review rules

Read the applicable [path-specific instructions](./instructions/) before authoring or reviewing changes. Use the same contracts in both roles and report only concrete impact from behavior or contracts the diff introduces or expands.

- Use the component, TypeScript, polymorphic component, and CSS instructions for changes in their scopes. See the [style guide](../.agents/skills/style-guide/SKILL.md) for component conventions.
- Follow `general-coding.instructions.md` for reference checks after renames or status changes, `adr.instructions.md` for ADRs, and `script-review.instructions.md` for script reviews.

Before pushing, run a review subagent on the complete branch diff against the
intended base, including uncommitted changes. Give it the same applicable
instruction files. Address concrete findings before pushing. If review subagents
are unavailable, report that limitation; do not claim an independent review.
This step does not authorize a push.

## User feedback on skills

- When a user explicitly corrects guidance from an active skill or requests a conflicting approach, point out the difference and ask whether it is a one-off exception or a lasting change
- If it is a lasting change, propose a specific update to the relevant skill or reference and obtain permission before editing
- Do not infer permanent guidance from a single action or exception

## Development setup

Use the Node.js version in [`.nvmrc`](../.nvmrc). Install dependencies when missing or when manifests change. When updating Node.js, keep [`.devcontainer/devcontainer.json`](../.devcontainer/devcontainer.json) and any hardcoded contributor guidance in sync with `.nvmrc`. CI reads the version from `.nvmrc`.

Use the [root npm scripts](../package.json) for repository tasks. `npm run build` excludes the example apps. Use the [turborepo skill](../.agents/skills/turborepo/SKILL.md) when working on task orchestration or caching.

## Validation

Run the smallest local checks that cover the change. Format changed files and choose lint, regression tests, and type checks based on what changed. For docs-only changes, check formatting, references, and any applicable docs checks. Broaden validation for cross-workspace, public API, or packaging changes, or when targeted checks leave a gap. [CI](./workflows/ci.yml) runs the full repository checks.

- Use `npm test -- --run <test-path>` for a focused Vitest run. Set `VITEST_FAIL_ON_CONSOLE=true` when reproducing CI failures on unexpected console output.
- Checks that import generated artifacts, such as the MCP tests, need a current React build. Finish any rebuild before running those checks because it clears `dist` and `generated`.
- For changes to appearance or accessibility behavior, run the relevant visual (`@vrt`) or accessibility (`@avt`) coverage. See the [testing guide](../contributor-docs/testing.md) for commands.

## Storybook

Use [component-docs](../.agents/skills/component-docs/SKILL.md) when looking up components or examples, [write-stories](../.agents/skills/write-stories/SKILL.md) when adding or changing stories, and [ui-review](../.agents/skills/ui-review/SKILL.md) when sharing a visual review. The [Storybook skill](../.agents/skills/storybook/SKILL.md) owns Primer's story conventions and preview commands. Start Storybook when a browser preview adds evidence about the change.

## Slots

Use the [slots skill](../.agents/skills/slots/SKILL.md) when changing components that use `__SLOT__`, `useSlots`, `isSlot`, or `asSlot`.

## Pull request creation

Use the [pull request template](./pull_request_template.md) and [PR description skill](../.agents/skills/pull-request-description/SKILL.md) when writing a PR. Check the [changeset policy](./instructions/changesets.instructions.md) against the final diff.
