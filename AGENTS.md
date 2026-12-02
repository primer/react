<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks, use the Storybook skills in this order:

1. `/component-docs`: look up existing components, props, and usage examples before editing.
2. `/write-stories`: write stories for each component created or changed.
3. `/ui-review`: tell the user how to review visible changes with this skill.

<!-- END:storybook-skills -->

Storybook's `tools test run` command requires `@storybook/addon-vitest`, which is not configured in this repository. Use the existing unit, accessibility, and visual test workflows instead.

Use `npx --no-install` for local Storybook commands when their packages are installed. Use CFS only when acquiring new packages.
