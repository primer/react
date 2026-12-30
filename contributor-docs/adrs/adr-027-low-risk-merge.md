# [ADR] Merge low-risk pull requests without code owner review

📆 Date: 2026-12-18

## Status

| Stage          | State                |
| -------------- | -------------------- |
| Status         | Proposed ❓          |
| Implementation | Adoption awaiting ⏸️ |

## Context

Today every pull request to `main` needs a code owner review. Many pull requests are low risk, and the review requirement slows them down. We want human review only on changes that need it.

We already label pull requests with `merge-risk: low` or `merge-risk: high`. The [merge-risk skill](../../.agents/skills/merge-risk/SKILL.md) defines these labels. A high risk pull request needs a human review. A low risk pull request is safe, reversible, or does not affect a public API.

We want a member of `@primer/engineer-reviewers` to waive the code owner review on a low risk pull request, including their own. The pull request must then merge when its required checks pass, with no more human action. GitHub does not support this directly:

- Ruleset bypass actors do not apply to auto-merge or to merge queue entry ([community discussion](https://github.com/orgs/community/discussions/208718)).
- So a bypass actor must merge directly with the REST API, after the required checks pass.

## Decision

We'll use the [Low-risk merge workflow](../../.github/workflows/low-risk-merge.yml) to merge low risk pull requests without a code owner review.

### Waiver

1. A member of `@primer/engineer-reviewers` adds the `code owner review: waived` label. The pull request author can add it to their own pull request. They can add it when they open the pull request, before the checks finish. See [Label name](#label-name) for why we chose this name.
2. The workflow makes sure that the person who added the label is a member of `@primer/engineer-reviewers`. If not, it removes the label and comments.
3. A GitHub App sets the `low-risk-merge` commit status on the head commit. The status shows who waived the review. It is the record of the waiver, and it applies only to that commit.

The waiver is a commit status, not only a label, for these reasons:

- A new commit does not have the status, so a waiver cannot apply to commits that nobody assessed.
- The workflow accepts only a status that the merge app created. A workflow in a pull request branch cannot create a valid waiver.
- The pull request author sees the status in the checks list, with the text "Waiting for required checks."

If someone removes the label, or pushes new commits, the workflow cancels the waiver. Before it merges, the workflow also makes sure that a member of `@primer/engineer-reviewers` added the newest waiver label, and that the app recorded the waiver after that label. An old waiver cannot apply when the pull request returns to an earlier commit.

### Changes that need code owner review

The release pull request from `changeset-release/main` cannot use a waiver. A pull request that changes build, dependency, release, or GitHub configuration files also cannot use a waiver. This includes `.github/**`, `script/**`, `packages/*/script/**`, package manifests, lockfiles, and build configuration.

The workflow checks these exclusions before it records a waiver and again before it merges. If an exclusion applies, it adds `merge-risk: high` and removes the low-risk and waiver labels. If it cannot verify the full list of changed files, it does not grant or act on a waiver.

### Merge after the required checks pass

The workflow checks the pull requests again when:

- someone adds the `code owner review: waived` or `merge-risk: low` label
- a `CI`, `Deploy Preview`, or `Fork Reports` workflow run completes
- a `github-ui / *` commit status changes
- every 15 minutes, in case the workflow misses an event

Each time, it finds open pull requests that have both labels and an active waiver on the head commit. It reads the required checks from the `main` branch rules. Then:

- If all required checks pass, the merge app squash-merges the commit that has the waiver.
- If a required check fails, the workflow removes the waiver label and comments with the failed checks.
- If a required check is pending or missing, the workflow waits.

A draft pull request, or a pull request with the `merge-risk: high` or `do not merge` label, waits. The labels can be added in any order.

The app is not a bypass actor on the Status Checks ruleset. If the workflow is wrong about the checks, GitHub still rejects the merge, and the workflow comments with the reason.

### New commits reset the assessment

A push (`synchronize`) removes both `merge-risk: low` and `code owner review: waived`. We must assess the risk again for the new commits. The label reset is in its own job, and no other run can cancel it.

### Label name

The label must be clear to the pull request author, not only to maintainers. Many authors are GitHub staff from other teams. They cannot add the label, but they see it when we add it. Before we add it, the merge box shows that the pull request waits for a code owner review. The label must tell them that this requirement no longer applies, and nothing else changes.

We chose `code owner review: waived` because:

- It names the one requirement that we remove, in the same words as the merge box.
- It does not suggest that the author merges the pull request, or that nobody reviewed it.

We considered these names:

| Name                        | Why it is not the best fit                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self-merge`                | It tells the author that they merge the pull request. They cannot. The Primer Merge app merges it.                                                            |
| `reviewless merge`          | It tells the author that nobody looked at the pull request. A maintainer did assess the merge risk. To readers outside the team, it sounds like a policy gap. |
| `auto-merge`                | Readers expect GitHub auto-merge. This workflow is a different mechanism. It merges with the REST API and skips the merge queue.                              |
| `review: waived`            | It does not say which review. Authors can think that all review is waived.                                                                                    |
| `review: code owner waived` | It groups with `review: ready` and `review: complete`, but it is harder to read.                                                                              |
| `cleared to merge`          | It does not say that a review requirement was removed.                                                                                                        |
| `merge-risk: confirmed`     | It groups with the `merge-risk:` labels, but it says nothing about review or merge to authors.                                                                |
| `merge: attested`           | It adds a new `merge:` prefix. "Attested" is not a common word for this action.                                                                               |
| `merge: low-risk`           | It is easy to confuse with `merge-risk: low`.                                                                                                                 |
| Any name with "approved"    | It is easy to confuse with a GitHub pull request review approval.                                                                                             |

### Merge app

We'll use a dedicated, org-owned "Primer Merge" GitHub App:

- Permissions: Contents: write, Pull requests: write, Commit statuses: write, and Members: read (organization).
- Installed on `primer/react` only.
- Configured with the `PRIMER_MERGE_APP_ID` repository variable.
- Its private key is the `PRIMER_MERGE_APP_PRIVATE_KEY` secret of the `low-risk-merge` environment. Only the `main` branch can deploy to that environment, so a workflow in a pull request branch cannot read the key.
- Added as a bypass actor on the Default Branch Protections, Require Codeowner Review, and Merge Queue rulesets.

### Workflow security

- The workflow uses `pull_request_target`, `workflow_run`, `status`, and `schedule` events. All of them run the version on `main`.
- The workflow reads the waiver policy from the same commit as the workflow. It never checks out or runs code from the pull request.
- The workflow sets `permissions: {}` at the top level and gives each job the least privilege it needs.
- The job that reads the checks uses the read-only `GITHUB_TOKEN`. Only the jobs that record a waiver or merge use the app key.

### Rollout

All jobs skip until `PRIMER_MERGE_APP_ID` is set. The workflow has no effect until an org owner creates the app and the environment. Before you enable it, check open pull requests that already have `merge-risk: low`. Pushes before enablement did not remove that label.

## Consequences

- Low risk pull requests merge when their checks pass, with no review and no more human action.
- A member of `@primer/engineer-reviewers` can merge their own low risk pull request without a review. This is the purpose of the change.
- The exclusions keep changes to the release, build, and dependency setup on the normal review path. They do not replace independent review of package source. A wrong `merge-risk: low` label can still let a risky source change merge.
- These pull requests skip the merge queue. They get no `merge_group` run.
- The app private key is a sensitive credential that can bypass review. Only this workflow uses it.
- A failed required check cancels the waiver. After a rerun passes, someone must add the label again.
- The workflow runs every 15 minutes. Most runs only read data and finish quickly.

## Alternatives

1. **Use the existing shared Primer app (`PRIMER_APP_ID_SHARED`).** Rejected. Every workflow that holds the shared key could then bypass review. @joshblack raised this concern in the team Slack thread.
2. **Use a personal-owned app.** Rejected. It is not appropriate for org governance.
3. **Use auto-merge or the merge queue.** Rejected. Neither honors ruleset bypass actors.
4. **Keep the status quo.** Require a code owner review for every pull request. Rejected because it keeps low risk pull requests waiting for review.
5. **Merge only when the label is added.** Rejected. The label must wait until the checks finish, and authors want to add it when they open the pull request.
6. **Wait for the checks inside one job, for example with `gh pr checks --watch`.** Rejected. It keeps a runner busy until the slowest check finishes. If the run is cancelled or times out, the merge is lost.
7. **Check only on a schedule.** Rejected as the only trigger. Each merge can wait up to 15 minutes after the checks pass. We keep the schedule as a fallback.
8. **Use only the label as the record of the waiver.** Rejected. A label does not belong to a commit. A commit status does.
