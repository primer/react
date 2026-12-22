import {documents, list, ownParts, row} from './rows.ts'
import type {CheckRow, ComponentEntry, ComponentPart} from './types.ts'

export const harnessFile = 'packages/react/src/__tests__/component-api-merge.test.tsx'

export interface HarnessResult {
  check: string
  verdict: 'fail' | 'pass' | 'n/a' | 'not rendered' | 'not observed' | 'unresolved'
  detail: string
}

export interface HarnessEntry {
  component: string
  part: string
  results: Array<HarnessResult>
}

export interface HarnessReport {
  testResults?: Array<{
    assertionResults?: Array<{meta?: {componentApiHarness?: HarnessEntry}}>
  }>
}

interface PartResult extends HarnessResult {
  part: string
}

// The harness records its results in the test meta of the Vitest JSON report.
export function readHarness(report: HarnessReport | null | undefined, component: string) {
  const entries = (report?.testResults ?? []).flatMap(file =>
    (file.assertionResults ?? []).map(test => test.meta?.componentApiHarness),
  )
  return entries.filter((entry): entry is HarnessEntry => entry?.component === component)
}

const mergeChecks = [
  'MERGE-HANDLER',
  'MERGE-HANDLER-ORDER',
  'MERGE-CLASS',
  'MERGE-STYLE-ATTR',
  'MERGE-REF',
  'SELECTOR-01',
  'ACCESS-01',
]

function describe(results: ReadonlyArray<PartResult>) {
  return list(
    results.map(result => `${result.part} ${result.detail}`),
    4,
  )
}

function harnessRow(id: string, results: ReadonlyArray<PartResult>): CheckRow {
  const result = {id}
  const by = (verdict: HarnessResult['verdict']) => {
    return results.filter(entry => entry.verdict === verdict)
  }
  const verdicts = ['fail', 'pass', 'n/a', 'not rendered', 'not observed', 'unresolved'] as const
  const [failed, passed, notApplicable, missing, unobserved, unresolved] = verdicts.map(by)
  const evidence = `${harnessFile}: ${describe([...failed, ...unresolved, ...passed, ...notApplicable, ...unobserved])}.`
  if (failed.length > 0) return {...result, verdict: 'GAP', evidence}
  if (unresolved.length > 0)
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence,
      reason:
        id === 'MERGE-HANDLER' && unresolved.every(entry => /not observed/.test(entry.detail))
          ? "The harness sees only the consumer handler. A reviewer confirms Primer attaches no handler to that event, or that the consumer's replaces it"
          : 'A reviewer checks the parts the harness could not decide',
    }
  if (passed.length === 0 && unobserved.length > 0)
    return {
      ...result,
      verdict: 'NOT MEASURED',
      evidence,
      reason:
        id === 'ACCESS-01'
          ? 'No part exposes a role the harness can see, for example a closed overlay. A reviewer checks the open state'
          : 'No part shows which handler ran first',
    }
  if (passed.length === 0 && missing.length === 0 && id === 'ACCESS-01')
    return {...result, verdict: 'NOT MEASURED', evidence, reason: 'No part renders an element the harness can check'}
  if (passed.length === 0 && missing.length === 0)
    return {...result, verdict: 'N/A', evidence, reason: 'No part renders an element of its own'}
  if (passed.length === 0)
    return {
      ...result,
      verdict: 'NOT MEASURED',
      evidence: `${harnessFile}: ${describe(missing)}.`,
      reason: 'The harness rendered no part for this check',
    }
  const missingNote = missing.length ? ` Not measured: ${describe(missing)}.` : ''
  if (id === 'ACCESS-01')
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence: `${evidence}${missingNote}`,
      reason: 'Roles, names and ID references pass. A reviewer checks keyboard and focus coverage in the tests',
    }
  if (missing.length > 0)
    return {
      ...result,
      verdict: 'UNRESOLVED',
      evidence: `${evidence}${missingNote}`,
      reason: 'Check by hand the parts that neither the Default nor the Default (With Parts) story renders',
    }
  return {...result, verdict: 'PASS', evidence}
}

// PARTS-STORY: a part the harness found in neither story. The root always renders in `Default`.
function partsStoryRow(component: string, entries: ReadonlyArray<HarnessEntry>) {
  const parts = entries.filter(entry => entry.part !== component)
  if (entries.length === 0)
    return row(
      'PARTS-STORY',
      'NOT MEASURED',
      `No harness case for ${component}.`,
      `Run ${harnessFile} for ${component} and pass --harness`,
    )
  if (parts.length === 0) return row('PARTS-STORY', 'N/A', `${harnessFile}: ${component} has no parts.`, 'No parts')
  const missing = parts.filter(entry => entry.results.some(result => result.verdict === 'not rendered'))
  if (missing.length === 0)
    return row('PARTS-STORY', 'PASS', `${harnessFile}: the graded stories render ${list(parts.map(p => p.part))}.`)
  return row(
    'PARTS-STORY',
    'GAP',
    `${harnessFile}: neither \`Default (With Parts)\` nor \`Default\` renders ${list(missing.map(p => p.part))}. Fix: add a \`Default (With Parts)\` story that composes the parts.`,
  )
}

// Replaces rows with harness results. Without a harness case, SELECTOR-01 and ACCESS-01 are not measured.
export function applyHarness(checks: ReadonlyArray<CheckRow>, component: string, entries: ReadonlyArray<HarnessEntry>) {
  const results = new Map<string, Array<PartResult>>()
  for (const entry of entries)
    for (const result of entry.results) {
      const byCheck = results.get(result.check) ?? []
      byCheck.push({...result, part: entry.part})
      results.set(result.check, byCheck)
    }
  const merged = [...checks, partsStoryRow(component, entries)]
  for (const id of mergeChecks) {
    const byCheck = results.get(id)
    if (byCheck) {
      merged.push(harnessRow(id, byCheck))
    }
  }
  for (const id of ['SELECTOR-01', 'ACCESS-01'])
    if (!merged.some(check => check.id === id))
      merged.push(
        row(
          id,
          'NOT MEASURED',
          `No harness case for ${component}.`,
          `Run ${harnessFile} for ${component} and pass --harness`,
        ),
      )
  const rootRef = results.get('MERGE-REF')?.find(result => result.part === component)
  const api = merged.findIndex(check => check.id === 'API-01')
  if (api !== -1 && rootRef && merged[api].verdict === 'NOT MEASURED') {
    const base = merged[api].evidence
    const refMessages: Partial<Record<HarnessResult['verdict'], string>> = {
      pass: 'The root forwards `ref`.',
      fail: 'The root does not forward `ref`.',
      'n/a': 'The root renders no element, so `ref` does not apply.',
    }
    const refText = refMessages[rootRef.verdict]
    if (refText) {
      const rest = {...merged[api]}
      delete rest.reason
      merged[api] = {
        ...rest,
        verdict: rootRef.verdict === 'fail' ? 'GAP' : 'PASS',
        evidence: `${base} ${refText}`,
      }
    }
  }
  return merged
}

// PART-AS from the props. The harness verifies the swap on every part that takes `as`.
export function checkAs(
  component: string,
  parts: ReadonlyArray<ComponentPart>,
  entries: ReadonlyArray<ComponentEntry>,
  harness: ReadonlyArray<HarnessEntry> = [],
) {
  const targets = ownParts(component, parts)
  const withAs = entries
    .filter(entry => targets.includes(entry.name) && documents(entry, 'as'))
    .map(entry => entry.name)
  const without = targets.filter(name => !withAs.includes(name))
  const swaps = harness.flatMap(entry =>
    entry.results.filter(result => result.check === 'PART-AS').map(result => ({...result, part: entry.part})),
  )
  if (swaps.length > 0) {
    const swapRow = harnessRow('PART-AS', swaps)
    if (swapRow.verdict === 'GAP' || (without.length === 0 && swapRow.verdict === 'PASS')) return swapRow
  }
  const verified = swaps.length > 0 ? ` ${harnessRow('PART-AS', swaps).evidence}` : ''
  return row(
    'PART-AS',
    'UNRESOLVED',
    `${withAs.length ? `\`as\` prop on ${list(withAs)}.` : 'No part has an `as` prop.'}${without.length ? ` No \`as\` prop on ${list(without)}.` : ''}${verified}`,
    without.length
      ? 'A reviewer checks each part without an `as` prop: a part that renders its own element is a PART-AS gap'
      : `Run ${harnessFile} and pass --harness to verify the swap`,
  )
}
