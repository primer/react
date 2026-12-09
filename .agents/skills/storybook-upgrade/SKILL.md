---
description: Use this skill when Storybook exists but needs an upgrade.
metadata:
    github-path: skills/storybook-upgrade
    github-pinned: v11.0.0-beta.5
    github-ref: refs/tags/v11.0.0-beta.5
    github-repo: https://github.com/storybookjs/skills
    github-repo-id: "1368691036"
    github-tree-sha: 9182d6ca188d58e0aa835d00b91de55ee26ce0ef
name: storybook-upgrade
---
Storybook must end up at 11.0 or later. An 11.0 prerelease (`11.0.0-alpha.x`, `-beta.x` or `-rc.x`) or a canary build (`0.0.0-pr-*`) also counts.

Read https://storybook.js.org/docs/releases/upgrading.md in its **entirety** to get the latest Storybook upgrade instructions. Fetch the raw file (for example with `curl -sL`): a web fetch tool that returns a summary leaves steps out.

If the latest stable release is below 11.0, upgrade to the 11.0 prerelease with `npx storybook@next upgrade` instead, and read https://storybook.js.org/docs/11/releases/upgrading.md, the instructions for that version.

Never run `create storybook` here: it installs Storybook in a project without one, and on top of an installed Storybook it mixes versions.

The upgrade goes one major version at a time: from Storybook 9, run `npx storybook@10 upgrade` first, then the upgrade to 11.0. From an older version, first run the upgrade of each major in between, such as `npx storybook@9 upgrade` from Storybook 8. Stop only when the installed `storybook` is 11.0 or later.

Keep the files the upgrade adds, such as the Storybook agent skills and `skills-lock.json`: they are part of the upgrade.
