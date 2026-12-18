import path from 'node:path'
import {fileURLToPath} from 'node:url'
import type {ESLint, Linter} from 'eslint'
import {list, row} from './rows.ts'
import type {Verdict} from './types.ts'

const review = 'A reviewer checks each location against the rule'

type FileKind = 'source' | 'test' | 'css'

interface Outcome {
  verdict: Verdict
  reason?: string
}

interface LabeledRules {
  rules: Array<string>
  label: string
}

interface LintCheck {
  id: string
  files: FileKind
  rules: Array<string>
  found: Outcome & {label: string}
  none: Outcome & {evidence: string}
  noFiles?: Outcome & {evidence: string}
  pass?: LabeledRules
  note?: LabeledRules
}

interface LintMessage {
  file?: string
  ruleId: string | null
  line?: number
  fatal?: boolean
  known?: boolean
  disabled?: boolean
}

// files: which of the component's files to lint. rules: flagged locations. pass: rules showing the
// pattern is followed. note: extra evidence. Each outcome maps to a verdict.
export const lintChecks: ReadonlyArray<LintCheck> = [
  {
    id: 'WRAPPER-SAFE',
    files: 'source',
    rules: [
      '@eslint-react/no-children-count',
      '@eslint-react/no-children-for-each',
      '@eslint-react/no-children-map',
      '@eslint-react/no-children-only',
      '@eslint-react/no-children-to-array',
      '@eslint-react/no-clone-element',
      'primer-local/element-type-check',
    ],
    found: {
      verdict: 'UNRESOLVED',
      label: 'Parent-child coupling',
      reason: 'A reviewer decides whether each one walks consumer children and is required',
    },
    note: {rules: ['component-api/slot-lookup'], label: 'Slot lookups are allowed'},
    none: {verdict: 'PASS', evidence: 'No Children traversal, cloneElement or type checks.'},
  },
  {
    id: 'CUSTOM-ELEMENT-01',
    files: 'source',
    rules: ['component-api/custom-element'],
    found: {verdict: 'UNRESOLVED', label: 'Custom element use', reason: review},
    none: {verdict: 'N/A', evidence: 'No custom element use.', reason: 'The component renders no custom element'},
  },
  {
    id: 'WARN-01',
    files: 'source',
    rules: ['primer-local/console-warning'],
    found: {verdict: 'UNRESOLVED', label: 'console.warn or console.error calls', reason: review},
    pass: {rules: ['component-api/warning-call'], label: 'Warnings use warning()'},
    none: {verdict: 'N/A', evidence: 'No development warnings.', reason: 'The component emits no development warnings'},
  },
  {
    id: 'RESP-01',
    files: 'source',
    rules: ['component-api/responsive-value'],
    found: {verdict: 'UNRESOLVED', label: 'useResponsiveValue calls', reason: review},
    pass: {rules: ['component-api/responsive-attributes'], label: 'Responsive props use getResponsiveAttributes()'},
    none: {verdict: 'N/A', evidence: 'No responsive props.', reason: 'The component has no responsive props'},
  },
  {
    id: 'LIVE-01',
    files: 'source',
    rules: ['primer-local/own-live-region'],
    found: {verdict: 'UNRESOLVED', label: 'Own live regions', reason: review},
    pass: {rules: ['component-api/shared-live-region'], label: 'Announcements use the shared live region'},
    none: {verdict: 'N/A', evidence: 'No announcements.', reason: 'The component announces nothing'},
  },
  {
    id: 'SNAPSHOT-01',
    files: 'test',
    rules: ['primer-local/render-tree-snapshot'],
    found: {verdict: 'GAP', label: 'Render-tree snapshots'},
    pass: {rules: ['component-api/snapshot'], label: 'Snapshots target single elements'},
    none: {verdict: 'PASS', evidence: 'No snapshot assertions.'},
    noFiles: {verdict: 'N/A', evidence: 'No test files.', reason: 'The component has no tests'},
  },
  {
    id: 'STYLE-01',
    files: 'css',
    rules: ['primer-react/component-layer'],
    found: {verdict: 'GAP', label: 'No `@layer primer.components.*`'},
    none: {verdict: 'PASS', evidence: 'Every CSS Module declares `@layer primer.components.*`.'},
    noFiles: {verdict: 'N/A', evidence: 'No component CSS Modules.', reason: 'The component has no CSS Modules'},
  },
]

function rulesFor(kind: FileKind) {
  return lintChecks
    .filter(check => check.files === kind)
    .flatMap(check => [...check.rules, ...(check.pass?.rules ?? []), ...(check.note?.rules ?? [])])
}

// Component rules come from script/eslint-rules, with the scopes eslint.config.mjs gives them. Hits
// recorded in eslint-suppressions.json are known violations; disable comments are reported apart.
async function eslintMessages(repoRoot: string, files: Array<string>, rules: ReadonlyArray<string>) {
  if (files.length === 0) return []
  const [{ESLint}, {default: tseslint}, {default: eslintReact}, {default: primerLocal}, {default: componentApi}] =
    await Promise.all([
      import('eslint'),
      import('typescript-eslint'),
      import('@eslint-react/eslint-plugin'),
      import('../eslint-rules/index.ts'),
      import('./eslint-plugin.ts'),
    ])
  const eslint = new ESLint({
    cwd: repoRoot,
    overrideConfigFile: true,
    applySuppressions: true,
    overrideConfig: {
      files: ['**/*.{js,jsx,mjs,ts,tsx}'],
      languageOptions: {parser: tseslint.parser},
      linterOptions: {reportUnusedDisableDirectives: 'off'},
      plugins: {
        // The plugin declares TypeScript-ESLint rule contexts, not ESLint's generic rule context.
        '@eslint-react': eslintReact as unknown as ESLint.Plugin,
        'primer-local': primerLocal,
        'component-api': componentApi,
      },
      rules: Object.fromEntries(rules.map(rule => [rule, 'error'])),
    },
  })
  const suppression = (message: Linter.SuppressedLintMessage) => {
    return message.suppressions.find(item => item.kind)?.kind
  }
  return (await eslint.lintFiles(files)).flatMap(result => [
    ...result.messages.map(message => ({...message, file: result.filePath})),
    ...result.suppressedMessages.map(message => ({
      ...message,
      file: result.filePath,
      known: suppression(message) === 'file',
      disabled: suppression(message) !== 'file',
    })),
  ])
}

async function stylelintMessages(files: Array<string>) {
  if (files.length === 0) return []
  const {default: stylelint} = await import('stylelint')
  const {results} = await stylelint.lint({
    files,
    config: {
      plugins: [fileURLToPath(new URL('./stylelint-plugin.ts', import.meta.url))],
      rules: {'primer-react/component-layer': true},
    },
  })
  return results.flatMap(result =>
    result.warnings.map(warning => ({ruleId: warning.rule, line: warning.line, file: result.source})),
  )
}

function lintRow(
  check: LintCheck,
  files: ReadonlyArray<string>,
  messages: ReadonlyArray<LintMessage>,
  repoRoot: string,
) {
  if (files.length === 0 && check.noFiles)
    return row(check.id, check.noFiles.verdict, check.noFiles.evidence, check.noFiles.reason)
  const mine = messages.filter(
    (message): message is LintMessage & {file: string} => message.file !== undefined && files.includes(message.file),
  )
  if (mine.some(message => message.fatal))
    return row(check.id, 'NOT MEASURED', 'A file did not parse.', 'Lint could not read every file')
  const at = (rules: ReadonlyArray<string>, {disabled = false, withRule = false} = {}) => {
    return [
      ...new Set(
        mine
          .filter(
            message =>
              message.ruleId !== null && rules.includes(message.ruleId) && Boolean(message.disabled) === disabled,
          )
          .map(message => {
            const tags = [withRule && message.ruleId, message.known && 'suppressed'].filter(Boolean)
            return `${path.relative(repoRoot, message.file)}:${message.line}${tags.length ? ` (${tags.join(', ')})` : ''}`
          }),
      ),
    ]
  }
  const found = at(check.rules, {withRule: check.rules.length > 1})
  const disabled = at(check.rules, {disabled: true, withRule: true})
  const extra = [
    check.note && at(check.note.rules).length ? ` ${check.note.label}: ${list(at(check.note.rules), 4)}.` : '',
    disabled.length ? ` Disabled: ${list(disabled, 4)}.` : '',
  ].join('')
  if (found.length > 0)
    return row(check.id, check.found.verdict, `${check.found.label}: ${list(found)}.${extra}`, check.found.reason)
  if (disabled.length > 0)
    return row(check.id, 'UNRESOLVED', `${extra.trim()}`, 'A reviewer checks the reason on each disable comment')
  const passing = check.pass ? at(check.pass.rules) : []
  if (check.pass && passing.length > 0) {
    return row(check.id, 'PASS', `${check.pass.label}: ${list(passing, 4)}.${extra}`)
  }
  return row(check.id, check.none.verdict, `${check.none.evidence}${extra}`, check.none.reason)
}

// `files` holds the component's source, test and CSS files.
export async function runLint(repoRoot: string, files: Record<FileKind, Array<string>>) {
  const messages = [
    ...(await eslintMessages(repoRoot, files.source, rulesFor('source'))),
    ...(await eslintMessages(repoRoot, files.test, rulesFor('test'))),
    ...(await stylelintMessages(files.css)),
  ]
  return lintChecks.map(check => lintRow(check, files[check.files], messages, repoRoot))
}
