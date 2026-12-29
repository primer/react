---
description: Run the Storybook story tests of a project, with their accessibility checks, and fix what fails.
metadata:
    github-path: skills/test-stories
    github-pinned: v11.0.0-beta.5
    github-ref: refs/tags/v11.0.0-beta.5
    github-repo: https://github.com/storybookjs/skills
    github-repo-id: "1368691036"
    github-tree-sha: 59b56c28782ea9620323a93565b5d3d460eb01f0
name: test-stories
---
Prerequisites:

1. Storybook must be installed in the project. Invoke the `/storybook-init` skill to set up Storybook, but only if the user explicitly invoked this skill and approves a Storybook installation.
2. Storybook must be 11.0 or later. An 11.0 prerelease (`11.0.0-alpha.x`, `-beta.x` or `-rc.x`) or a canary build (`0.0.0-pr-*`) also counts. Treat a request to set up or install Storybook as approval to perform any required Storybook upgrade. For other requests, invoke the `/storybook-upgrade` skill only after the user explicitly approves an upgrade.

Run every Storybook CLI command from the package where Storybook is installed (in a monorepo often a leaf package such as `packages/ui`).

If the sandbox blocks network access or ports, request escalated permissions for Storybook CLI commands.

Run `npx storybook skills test-stories` in a command of its own, without `head` or `tail`, and follow its output: the command that runs the story tests of this project, and how to handle failing tests and accessibility violations.
