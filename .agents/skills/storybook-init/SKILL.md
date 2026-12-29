---
description: Use when adding Storybook to a project that has no `storybook` dependency yet.
metadata:
    github-path: skills/storybook-init
    github-pinned: v11.0.0-beta.5
    github-ref: refs/tags/v11.0.0-beta.5
    github-repo: https://github.com/storybookjs/skills
    github-repo-id: "1368691036"
    github-tree-sha: 7161481019914bb2122380d199036f2890175978
name: storybook-init
---
If Storybook is already installed (a `storybook` dependency in `package.json`, or a `.storybook/` directory), do not install it again: switch to `/storybook-setup`.

1. First check the latest stable release with `npm view create-storybook version`. If it is below 11.0, run `npm create storybook@next` inside your project's root directory to get the 11.0 prerelease; otherwise run `npm create storybook@latest`. Add no flags such as `--skip-install`: it detects that an agent runs it, installs the dependencies and asks no questions. Keep the files it adds, such as the Storybook agent skills and `skills-lock.json`. Use the matching package-manager command with the same tag when appropriate, such as `pnpm create storybook@next`.
2. Invoke the `/storybook-setup` skill to help the user set up project-specific Storybook configuration, such as the `.storybook/preview.ts` file.
