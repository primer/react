# Migrations

Find changes introduced after your installed version and follow the relevant
guides in release order. Also check for deprecated APIs still in use, even if
their deprecation predates your installed version.

## Guides

| Version introduced | Entrypoint                   | Export(s)                            | Description                                                                        |
| :----------------- | :--------------------------- | :----------------------------------- | :--------------------------------------------------------------------------------- |
| 38.48.0            | `@primer/react`              | `IssueLabelToken`                    | [Replace IssueLabelToken with IssueLabel](guides/issue-label-token.md)             |
| 38.47.0            | `@primer/react`              | `Timeline`                           | [Update Timeline for ordered list semantics](guides/timeline-list-semantics.md)    |
| 38.37.0            | `@primer/react`              | `Flash`                              | [Replace Flash with Banner](guides/flash.md)                                       |
| 38.36.0            | `@primer/react`              | `ThemeProvider`, `theme`, `useTheme` | [Move to CSS-based theming](guides/theme-provider.md)                              |
| 38.0.0             | `@primer/react`              | `Box`, `BoxProps`, `sx`, `SxProp`    | [Replace Box and sx with HTML and CSS Modules](guides/box-and-sx.md)               |
| 37.19.0            | `@primer/react/experimental` | `SelectPanel`                        | [Replace experimental SelectPanel with stable SelectPanel](guides/select-panel.md) |

The version is when the deprecation or breaking change was introduced, not
necessarily when the replacement first became available. Deprecation does not
mean removal; each guide describes the required changes and any interim options.

This index is not a complete history. Consult the [package changelog](../../CHANGELOG.md)
for releases not covered here and check the target version's component types and examples.
For early releases, see the [historical migration guide](https://github.com/primer/react/blob/3a87b767beab6427e343327fd8f1e93a6b6f1111/migrating.md#400-beta).
Use the target release's docs when upgrading; your installed copy cannot describe
later changes. Entries marked **Unreleased** describe pending changes, not
published APIs. Replace that marker with the actual version when released.
