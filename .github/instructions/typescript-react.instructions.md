---
applyTo: '**/*.ts,**/*.tsx'
---

# Project coding standards for TypeScript and React

Apply the [general coding guidelines](./general-coding.instructions.md) to all code.

## General Conventions

- Lint changed TypeScript files with `npx --no-install eslint --max-warnings=0 <changed-files>`. Use `--fix` on those files when needed.

## TypeScript Guidelines

- Use TypeScript for all new code
- Follow functional programming principles where possible
- Use interfaces for data structures and type definitions
- Prefer immutable data (const, readonly)
- Use optional chaining (?.) and nullish coalescing (??) operators

## React Guidelines

- Use functional components with hooks
- Follow the React hooks rules (no conditional hooks)
- Use React.FC type for components with children
- Keep components small and focused
- Use CSS modules for component styling

## Storybook Guidelines

For story files, follow the [Primer Storybook conventions](../../.agents/skills/storybook/SKILL.md#writing-stories).

## Behavior and regression tests

- Test each new public behavior branch, including controlled and uncontrolled behavior and defaults when applicable.
- Add a regression test for each bug fix that fails without the fix. Use type tests for type-only fixes.
- Test observable behavior and public contracts, not implementation details. Extend existing suites rather than duplicating coverage.
- Use the [testing skill](../../.agents/skills/testing/SKILL.md) for script, component, and hook test conventions.
