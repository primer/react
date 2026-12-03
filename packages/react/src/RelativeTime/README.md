# React-first RelativeTime (experimental)

This work combines the serialized-attribute fix from #8478 with the native React
experiment from #8250. Stable `RelativeTime` still renders `<relative-time>`;
`ExperimentalRelativeTime` renders a native `<time>` with no shadow DOM or
custom-element lifecycle. The stable API is not silently switched to a different
ref/event target.

## SSR contract

```tsx
import {ExperimentalRelativeTime, RelativeTimeProvider} from '@primer/react/experimental'

// Capture once per request and serialize in the same payload used for hydration.
const timestampSettings = {
  referenceTime: 1770000000000,
  lang: 'en',
  timeZone: 'America/Los_Angeles',
  preferAbsoluteTime: false,
}

function App() {
  return (
    <RelativeTimeProvider {...timestampSettings}>
      <ExperimentalRelativeTime datetime="2026-02-02T00:00:00Z" />
    </RelativeTimeProvider>
  )
}
```

- Both hosts must receive the **same** reference timestamp, locale, time zone,
  preference, and date. Do not initialize `referenceTime` independently with
  `Date.now()` on the server and client. A provider avoids threading these through
  every timestamp. Individual components may override the provider.
- With a reference timestamp, SSR renders the actual formatted text and title.
  Hydration reuses the same inputs, then live updates use the client clock.
- Without a reference timestamp, SSR and hydration render an absolute date,
  including its year. Relative text progressively enhances after hydration. This
  path is mismatch-safe, but **does not eliminate the absolute-to-relative text
  change**. Use shared inputs for matching initial relative output.
- Locale and time zone default to `en` and `UTC` on **both** hosts. Browser or
  document defaults are not read during rendering. Pass user settings explicitly;
  the server cannot infer the browser's time zone. Pass `hourCycle` as well when
  SSR knows the viewer's 12/24-hour preference.
- Explicit children are an SSR fallback and are preserved for hydration (including
  `0`, empty strings, and markup), then replaced by formatted text on the client.
  Missing/invalid dates preserve children and omit generated datetime/title values.
- ISO date-times without an offset are interpreted as UTC. Prefer ISO strings
  containing `Z` or an explicit offset; avoid implementation-dependent date strings.
- No `suppressHydrationWarning` is needed for the native implementation. As with
  any Intl-based SSR, server and browser need compatible locale data. This does
  not guarantee identical bytes across arbitrary ICU/CLDR versions.

## Stable output in tests and stories

Pass `live={false}` with a `referenceTime` to format every timestamp against that time. No timers are scheduled, so the text never changes after mount. Use this in unit tests, Storybook stories, and visual regression tests instead of mocking `RelativeTime` or masking timestamps.

```tsx
import {render, screen} from '@testing-library/react'
import {ExperimentalRelativeTime, RelativeTimeProvider} from '@primer/react/experimental'

render(
  <RelativeTimeProvider referenceTime={Date.parse('2024-03-07T12:00:00Z')} live={false}>
    <ExperimentalRelativeTime datetime="2024-03-07T11:55:00Z" />
  </RelativeTimeProvider>,
)

expect(screen.getByText('5 minutes ago')).toBeInTheDocument()
```

- Locale and time zone default to `en` and `UTC` instead of the host's settings, so output doesn't vary with a machine's locale or time zone. Exact text can still differ between runtimes with different ICU/CLDR data, so pin the browser or Node version used for snapshots. Set `lang` or `timeZone` on the provider to test other settings.
- `live` can also be set on an individual timestamp, which overrides the provider.
- Without a `referenceTime`, `live={false}` formats against the client clock at mount and does not update afterwards.
- Fake timers are not required. To test live updates, keep `live` enabled and use `vi.useFakeTimers()` with `vi.setSystemTime()`.

## Behavior and compatibility

The experiment supports auto, relative, datetime, duration, elapsed, and micro
formats; tense, threshold, precision, format style, empty date-format fields,
custom titles, refs, and live updates. `preferAbsoluteTime` preserves duration and
elapsed formats but applies to micro timestamps as well as other date displays.
The default calendar prefix is `on` for English locales and empty for other
locales; consumers can supply a localized `prefix` explicitly.
Micro timestamps with past/future tense include the localized relative suffix;
an explicit threshold switches them to calendar dates beyond that cutoff.
Formatting objects are
cached with a bounded cache; duration formatting does not switch algorithms based
on the host's `Intl.DurationFormat` availability.

Update events bubble from the actual `<time>` and include old/new text and title.
The callback receives that event, with a native time element as its target.
Cleanup removes event listeners and timers, including in StrictMode.

This is deliberately **not** an unqualified stable replacement yet:

- Stable refs target `RelativeTimeElement`; experimental refs target
  `HTMLTimeElement`. Element methods and formatting attributes are not reproduced.
- `week` and `millisecond` precision remain stable-only.
- Document `lang`, `time-zone`, and `data-prefers-absolute-time` inheritance must
  be replaced by explicit provider inputs before migrating consumers that rely on
  it. Preference updates must update the provider too.
- Tests that inspect custom-element attributes/shadow text and screenshot masks
  targeting `relative-time` need to account for native `<time>` output.
- Large list scheduling still needs profiling before broad rollout; this local
  implementation uses adaptive, cleaned-up timers per mounted timestamp.

## Local checks

```sh
npm test -- --run --project=@primer/react packages/react/src/RelativeTime
npm test -- --run --project='@primer/react (node)' packages/react/src/__tests__/ssr.test.tsx packages/react/src/__tests__/exports.test.ts
npm run type-check -w @primer/react
npm run build
```
