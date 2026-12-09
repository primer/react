---
applyTo: '**'
---

# Project general coding standards

## General Conventions

- Format changed files with `npx --no-install prettier --write <changed-files>` before handoff.

## Naming Conventions

- Use PascalCase for component names, interfaces, and type aliases
- Use camelCase for variables, functions, and methods

## Reference checks

After renaming an identifier, artifact, or path, search for its producers and
consumers. Check literal references and regex or glob patterns, especially in
workflows. Make sure renamed artifacts still match only their intended consumers.

After a status change, update current claims and conditional wording in related
documentation. Preserve historical context. Complete these checks before
finishing the change.
