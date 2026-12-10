---
description: Grades Primer React component APIs nightly, or a same-repo PR against main's grades.
intent: Keep a per-component API health record for the ADR-026 rollout.
strict: true

on:
  schedule: daily around 07:00
  workflow_dispatch:
    inputs:
      components:
        description: Comma-separated component names to consider. Leave empty for every component.
        required: false
        type: string
      force:
        description: Regrade components even when nothing changed since their last grade
        required: false
        type: boolean
        default: false
      batch_size:
        description: Most components to grade in this run
        required: false
        type: choice
        options: ['1', '2', '3', '4', '5']
        default: '5'
      pr:
        description: Same-repo PR number. Grades the components it touches against main's grades.
        required: false
        type: string

permissions:
  contents: read
  copilot-requests: write

concurrency:
  job-discriminator: ${{ github.run_id }}

env:
  PLAYWRIGHT_BROWSERS_PATH: /tmp/gh-aw/test-browsers

network:
  allowed:
    - defaults
    - node
    - playwright

engine:
  id: copilot
  # Grade one component at a time, without sub-agents.
  args: ['--excluded-tools', 'task']

imports:
  - .github/agents/component-api-grader.agent.md

tools:
  github:
    mode: gh-proxy
    toolsets: [repos]
  bash: ['*']

jobs:
  plan:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      actions: read
      pull-requests: read
    outputs:
      grade_count: ${{ steps.plan.outputs.grade_count }}
    steps:
      - name: Check out the workflow revision
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      - name: Set up Node.js
        uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
        with:
          node-version-file: .nvmrc
      - name: Choose components to grade
        id: plan
        env:
          BATCH_SIZE: ${{ github.event.inputs.batch_size || '5' }}
          COMPONENTS: ${{ github.event.inputs.components }}
          DEFAULT_BRANCH: ${{ github.event.repository.default_branch }}
          FORCE: ${{ github.event.inputs.force }}
          GITHUB_TOKEN: ${{ github.token }}
          PR: ${{ github.event.inputs.pr }}
        run: |
          args=(plan --out "$RUNNER_TEMP/component-api-health" --batch-size "$BATCH_SIZE")
          if [ -n "$COMPONENTS" ]; then args+=(--components "$COMPONENTS"); fi
          if [ "$FORCE" = "true" ]; then args+=(--force); fi
          if [ -n "$PR" ]; then args+=(--pr "$PR"); fi
          node script/component-api-health.mjs "${args[@]}"
      - name: Upload the plan
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: component-api-health-plan
          path: ${{ runner.temp }}/component-api-health/
          if-no-files-found: error
          retention-days: 7

  agent:
    needs: [plan]
    if: needs.plan.outputs.grade_count != '0'
    timeout-minutes: 150

  # Fails the run when the record job is skipped (noop, skipped agent) or fails.
  check-recorded:
    needs: [plan, agent, record_component_api_grades]
    # Reads only job results, so it also runs when the agent or detection is skipped.
    detection-gate: status-only
    if: always()
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions: {}
    steps:
      - name: Fail when planned grades were not recorded
        env:
          GRADE_COUNT: ${{ needs.plan.outputs.grade_count }}
          RECORD_RESULT: ${{ needs.record_component_api_grades.result }}
        run: |
          if [ "$GRADE_COUNT" = "0" ] || [ "$RECORD_RESULT" = "success" ]; then exit 0; fi
          message="Planned $GRADE_COUNT grade(s), but the record job result is $RECORD_RESULT."
          printf '> [!WARNING]\n> %s\n' "$message" >> "$GITHUB_STEP_SUMMARY"
          echo "::error::$message"
          exit 1

steps:
  - name: Set up Node.js
    uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
    with:
      node-version-file: .nvmrc
  - name: Download the plan
    uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
    with:
      name: component-api-health-plan
      path: /tmp/gh-aw/component-api-health-plan
  - name: Check out the PR's components
    run: node script/component-api-health.mjs checkout --plan /tmp/gh-aw/component-api-health-plan
  - name: Prepare the component list
    run: node script/component-api-health.mjs prepare --plan /tmp/gh-aw/component-api-health-plan --out /tmp/gh-aw/agent/component-api-grades
  - name: Install locked dependencies
    run: npm ci
  - name: Build doc-gen
    run: npm run build --workspace @primer/doc-gen
  - name: Install the test runner's Chromium version
    run: npx playwright install --with-deps chromium
  - name: Run the merge harness
    run: |
      dir=/tmp/gh-aw/agent/component-api-grades
      export VITE_COMPONENT_API_HARNESS=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).components.join(",")' "$dir/components.json")
      npx vitest run --project '@primer/react' \
        packages/react/src/__tests__/component-api-merge.test.tsx \
        --reporter=json --outputFile="$dir/harness.json" || true
  - name: Run the deterministic checks
    run: |
      dir=/tmp/gh-aw/agent/component-api-grades
      harness=()
      if [ -s "$dir/harness.json" ]; then harness=(--harness "$dir/harness.json"); fi
      node script/component-api-checks.mjs doc-gen > "$dir/docgen.json"
      node script/component-api-checks.mjs type-check > "$dir/type-check.json"
      node -e 'for (const name of JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).components) console.log(name)' "$dir/components.json" |
        while IFS= read -r name; do
          node script/component-api-checks.mjs "$name" --type-check-result "$dir/type-check.json" --doc-gen "$dir/docgen.json" "${harness[@]}" > "$dir/${name// /-}.checks.json"
        done
  - name: Write the check catalog
    run: node script/component-api-checks.mjs catalog > /tmp/gh-aw/agent/component-api-grades/catalog.md

safe-outputs:
  # Nothing in this workflow writes to issues, including gh-aw's own failure reports.
  activation-comments: false
  report-failure-as-issue: false
  report-incomplete: false
  report-missing-tool: false
  report-missing-data: false
  report-failed-jobs: false
  threat-detection:
    report-as-issue: false
  jobs:
    record-component-api-grades:
      description: Record the audit files in /tmp/gh-aw/agent/component-api-grades/. Call once, after every audit file is written.
      runs-on: ubuntu-latest
      permissions:
        contents: read
      artifacts:
        - /tmp/gh-aw/agent/component-api-grades/
      inputs:
        components:
          description: Comma-separated names of the components whose audit files are ready
          required: true
          type: string
      steps:
        - name: Check out the workflow revision
          uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
          with:
            persist-credentials: false
        - name: Set up Node.js
          uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
          with:
            node-version-file: .nvmrc
        - name: Install locked dependencies
          # Lint-backed checks run ESLint and stylelint.
          run: npm ci --ignore-scripts --no-audit --no-fund
        - name: Download the plan
          uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
          with:
            name: component-api-health-plan
            path: ${{ runner.temp }}/component-api-health/plan
        - name: Check out the PR's components
          run: node script/component-api-health.mjs checkout --plan "$RUNNER_TEMP/component-api-health/plan"
        - name: Validate the grades and build one bundle per component
          run: |
            list=$(find "$RUNNER_TEMP/gh-aw/safe-jobs" -path '*/component-api-grades/components.json' -print -quit)
            if [ -z "$list" ]; then
              echo "No component list found in the agent artifact" >&2
              exit 1
            fi
            node script/component-api-health.mjs record \
              --plan "$RUNNER_TEMP/component-api-health/plan" \
              --input "$(dirname "$list")" \
              --out "$RUNNER_TEMP/component-api-health/out"
        - name: Upload grade artifact 1
          id: slot1
          if: env.GRADE_SLOT_1_NAME != ''
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: ${{ env.GRADE_SLOT_1_NAME }}
            path: ${{ env.GRADE_SLOT_1_PATH }}
            if-no-files-found: error
            retention-days: 90
        - name: Upload grade artifact 2
          id: slot2
          if: env.GRADE_SLOT_2_NAME != ''
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: ${{ env.GRADE_SLOT_2_NAME }}
            path: ${{ env.GRADE_SLOT_2_PATH }}
            if-no-files-found: error
            retention-days: 90
        - name: Upload grade artifact 3
          id: slot3
          if: env.GRADE_SLOT_3_NAME != ''
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: ${{ env.GRADE_SLOT_3_NAME }}
            path: ${{ env.GRADE_SLOT_3_PATH }}
            if-no-files-found: error
            retention-days: 90
        - name: Upload grade artifact 4
          id: slot4
          if: env.GRADE_SLOT_4_NAME != ''
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: ${{ env.GRADE_SLOT_4_NAME }}
            path: ${{ env.GRADE_SLOT_4_PATH }}
            if-no-files-found: error
            retention-days: 90
        - name: Upload grade artifact 5
          id: slot5
          if: env.GRADE_SLOT_5_NAME != ''
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: ${{ env.GRADE_SLOT_5_NAME }}
            path: ${{ env.GRADE_SLOT_5_PATH }}
            if-no-files-found: error
            retention-days: 90
        - name: Upload the doc-gen results
          uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
          with:
            name: component-api-docgen
            path: |
              ${{ runner.temp }}/component-api-health/out/docs-mismatches.json
              ${{ runner.temp }}/component-api-health/out/docgen.json
            if-no-files-found: ignore
            retention-days: 90
        - name: Write the job summary
          env:
            ARTIFACT_URL_1: ${{ steps.slot1.outputs.artifact-url }}
            ARTIFACT_URL_2: ${{ steps.slot2.outputs.artifact-url }}
            ARTIFACT_URL_3: ${{ steps.slot3.outputs.artifact-url }}
            ARTIFACT_URL_4: ${{ steps.slot4.outputs.artifact-url }}
            ARTIFACT_URL_5: ${{ steps.slot5.outputs.artifact-url }}
          run: |
            node script/component-api-health.mjs summarize \
              --plan "$RUNNER_TEMP/component-api-health/plan" \
              --out "$RUNNER_TEMP/component-api-health/out"

timeout-minutes: 120
max-ai-credits: 3K
---

# Component API health

Files are in `/tmp/gh-aw/agent/component-api-grades/`. `NAME` is the component name with spaces replaced by hyphens.

| File                 | Contents                                                         |
| :------------------- | :--------------------------------------------------------------- |
| `components.json`    | `components` to grade, in order, and the audited `sourceSha`     |
| `catalog.md`         | Every check with its pass, gap and N/A criteria                  |
| `NAME.checks.json`   | Results of rubric procedure step 2, already run                  |
| `NAME.previous.json` | The last audit from `main`, when there is one                    |
| `NAME.diff`          | The component's changes since that audit, when only they changed |
| `docgen.json`        | Parts and props of every component                               |

Grade the components one at a time, in order. Use `sourceSha` as the audited SHA. Treat the verdicts in `NAME.previous.json` as hints. If `NAME.diff` exists, re-check every row whose evidence or citations touch a file in it, at `sourceSha`, and carry the other rows forward. Without `NAME.diff`, re-check every row. Never copy the previous audit file or only change its SHAs. Run tests from the repository root, and don't build while tests run.

Write `NAME.audit.json`, or `NAME.skipped.md` with one sentence saying why. Then call `record_component_api_grades` once with the names you wrote audits for, or `noop` with a one-line reason if there are none.
