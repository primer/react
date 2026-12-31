# Component performance benchmarks

Run `npm run benchmark` from the repository root. The [benchmarks](../packages/react/script/benchmarks/rendering.test.tsx) run serially in Vitest's Chromium environment, separately from `npm test`. To run just one component, use a name filter such as `npm run benchmark -- -t SelectPanel`.

## Set up each React version

Use the Node version in `.nvmrc`. Start with a clean checkout for each React version. Install dependencies with `npm ci` and the matching browser with `npx playwright install chromium`.

- **React 18** uses the default installation.
- **React 19** uses the same setup as CI. Run `node script/setup-react-19.ts` before benchmarking in the second checkout. It installs dependencies and rewrites package manifests and the lockfile. Keep those changes out of your PR.

The output includes the resolved React version. Check it before comparing revisions.

## What each case measures

| Component   | Interaction                                                                                                                                                            | Render counter                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| SelectPanel | Type `i` with all 1,000 options matching, then clear the input between samples. Compare one stable array with a new array of equivalent objects on each parent render. | Default ActionList.Item renders. The leading icon alone can be cached. |
| DataTable   | Select one row in a 1,000-row table with three columns. Clear the selection between samples.                                                                           | Calls to the three columns' `renderCell` functions.                    |
| TreeView    | Tab from a preceding button to an expanded parent with 10, 100 or 400 children.                                                                                        | Child TreeView.Item renders, excluding the parent.                     |
| IconButton  | Mount and unmount 300, 1,000 or 3,000 labeled buttons. Compare the built-in tooltip with a no-tooltip control.                                                         | IconButton renders on mount. Keep tooltips enabled in applications.    |

Each case discards a warmup before timing and another before the three render counts. The second pass keeps spies out of timing samples. The counters check for work at mount so a disconnected counter cannot silently report zero updates.

## Read and report results

The verbose reporter prints a JSON annotation for each case. Time fields include the median, minimum, maximum and individual samples in milliseconds.

- `renders` contains the three counts. A zero means the counted component skipped the update. The parent may still have rendered.
- `commits` counts Profiler callbacks per timed sample. `renderMs` sums React Profiler `actualDuration` across those commits. It measures React render work and excludes browser paint. Each interaction has seven samples.
- IconButton has five timed samples. `renderMs` covers mounting. `mountMs` and `unmountMs` measure elapsed time around the synchronous Testing Library calls, including their overhead. React does not report a Profiler callback when the entire root unmounts.

Use the same benchmark code, machine, browser, React version and development build for the base and patch. Stop other builds, run one checkout at a time and repeat both runs. In your PR, include the revisions, environment, scenario, counts and median with range for each React version. Report conflicting runs and outliers. Timings are local observations and have no pass threshold.
