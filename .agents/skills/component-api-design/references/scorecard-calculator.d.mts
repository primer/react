export type Severity = 'BLOCK' | 'FIX' | 'NIT'
export type Classification = 'ADR GAP' | 'DEFECT'
export type Verdict = 'PASS' | 'GAP' | 'N/A' | 'NOT MEASURED' | 'UNRESOLVED'
export type LetterGrade = 'A' | 'B' | 'C' | 'D' | 'F'

export interface Citation {
  path: string
  line: string
  sha: string
}

export interface Finding {
  id: string
  checkId: string
  severity: Severity
  classification: Classification
  title: string
  reachableUseCase: string
  observedGap: string
  additiveFix: string
  citations: Array<Citation>
}

interface AuditRow {
  id: string
  evidence: string
  reason?: string
}

export type AuditCheck = AuditRow &
  ({verdict: 'GAP'; findingId: string} | {verdict: Exclude<Verdict, 'GAP'>; findingId?: never})

export interface Audit {
  component: string
  sourceSha: string
  checks: Array<AuditCheck>
  findings: Array<Finding>
}

export interface Grade {
  component: string
  rubricVersion: string
  score: number | null
  grade: LetterGrade | null
  status: 'complete' | 'partial'
  notMeasured: number
  unresolved: number
  passWeight: number
  gapWeight: number
  sections: Array<{
    id: number
    name: string
    score: number | null
    findings: number
  }>
}

interface Source {
  doc: string
  quote: string
}

interface Document {
  path: string
  sha: string
}

interface LineRange {
  start: number
  end: number
}

interface ResolvedSource extends Source, Document {
  lines: string
  url: string
}

interface Check {
  section: number
  weight: number
  method: 'deterministic' | 'assisted' | 'manual'
  severity: Severity
  title: string
  intent: string
  pass: string
  gap: string
  na?: string
  judgment?: ReadonlyArray<string>
  sources: ReadonlyArray<Source>
}

interface CheckReference {
  id: string
  title: string
  section: number
  candidate: boolean
  url: string
  sectionUrl: string
  rule: string
  sources: Array<ResolvedSource>
}

type ReadDocument = (document: Document) => string

export const rubricVersion: string
export const sections: Readonly<Record<number, string>>
export const checks: Readonly<Record<string, Check>>
export const sourceDocuments: Readonly<Record<string, Document>>
export const rubricPath: string
export const catalogPath: string
export const rubricAnchors: {
  classifications: Readonly<Record<Classification | 'CANDIDATE', string>>
  severities: Readonly<Record<Severity, string>>
}
export const severities: ReadonlyArray<Severity>

export function rubricUrl(rubricSha: string, anchor: string): string
export function documentUrl(doc: string): string
export function catalogUrl(rubricSha: string, key: string | number): string
export function readPinnedDocument(document: Document): string
export function findQuote(text: string, quote: string): LineRange | null
export function resolveSource(source: Source, readDocument?: ReadDocument): ResolvedSource
export function checkReferences(rubricSha: string, readDocument?: ReadDocument): Partial<Record<string, CheckReference>>
export function renderCatalog(readDocument?: ReadDocument): string
export function assert(condition: unknown, message: string): asserts condition
export function letterGrade(score: number): LetterGrade
export function validateAudit(audit: unknown): asserts audit is Audit
export function calculateAudit(audit: unknown): Grade
