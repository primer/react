import {
  rubricVersion as untypedRubricVersion,
  sections as untypedSections,
  checks as untypedChecks,
  sourceDocuments as untypedSourceDocuments,
  rubricPath as untypedRubricPath,
  catalogPath as untypedCatalogPath,
  rubricAnchors as untypedRubricAnchors,
  severities as untypedSeverities,
  rubricUrl as untypedRubricUrl,
  documentUrl as untypedDocumentUrl,
  catalogUrl as untypedCatalogUrl,
  readSourceDocument as untypedReadSourceDocument,
  findQuote as untypedFindQuote,
  resolveSource as untypedResolveSource,
  checkReferences as untypedCheckReferences,
  renderCatalog as untypedRenderCatalog,
  assert as untypedAssert,
  letterGrade as untypedLetterGrade,
  validateAudit as untypedValidateAudit,
  calculateAudit as untypedCalculateAudit,
} from '../../.agents/skills/component-api-design/references/scorecard-calculator.mjs'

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
}

interface LineRange {
  start: number
  end: number
}

export interface ResolvedSource extends Source, Document {
  sha: string
  lines: string
  url: string
}

export interface Check {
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

export interface CheckReference {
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

interface ScorecardCalculator {
  rubricVersion: string
  sections: Readonly<Record<number, string>>
  checks: Readonly<Record<string, Check>>
  sourceDocuments: Readonly<Record<string, Document>>
  rubricPath: string
  catalogPath: string
  rubricAnchors: {
    classifications: Readonly<Record<Classification | 'CANDIDATE', string>>
    severities: Readonly<Record<Severity, string>>
  }
  severities: ReadonlyArray<Severity>
  rubricUrl(rubricSha: string, anchor: string): string
  documentUrl(doc: string, ref?: string): string
  catalogUrl(rubricSha: string, key: string | number): string
  readSourceDocument(document: Document): string
  findQuote(text: string, quote: string): LineRange | null
  resolveSource(source: Source, readDocument?: ReadDocument, ref?: string): ResolvedSource
  checkReferences(rubricSha: string, readDocument?: ReadDocument): Partial<Record<string, CheckReference>>
  renderCatalog(readDocument?: ReadDocument): string
  assert(condition: unknown, message: string): asserts condition
  letterGrade(score: number): LetterGrade
  validateAudit(audit: unknown): asserts audit is Audit
  calculateAudit(audit: unknown): Grade
}

// The calculator is untyped JavaScript owned by the component-api-design skill. This is its typed boundary.
const untypedCalculator = {
  rubricVersion: untypedRubricVersion,
  sections: untypedSections,
  checks: untypedChecks,
  sourceDocuments: untypedSourceDocuments,
  rubricPath: untypedRubricPath,
  catalogPath: untypedCatalogPath,
  rubricAnchors: untypedRubricAnchors,
  severities: untypedSeverities,
  rubricUrl: untypedRubricUrl,
  documentUrl: untypedDocumentUrl,
  catalogUrl: untypedCatalogUrl,
  readSourceDocument: untypedReadSourceDocument,
  findQuote: untypedFindQuote,
  resolveSource: untypedResolveSource,
  checkReferences: untypedCheckReferences,
  renderCatalog: untypedRenderCatalog,
  assert: untypedAssert,
  letterGrade: untypedLetterGrade,
  validateAudit: untypedValidateAudit,
  calculateAudit: untypedCalculateAudit,
}
const calculator: ScorecardCalculator = untypedCalculator as unknown as ScorecardCalculator

export const {
  rubricVersion,
  sections,
  checks,
  sourceDocuments,
  rubricPath,
  catalogPath,
  rubricAnchors,
  severities,
  rubricUrl,
  documentUrl,
  catalogUrl,
  readSourceDocument,
  findQuote,
  resolveSource,
  checkReferences,
  renderCatalog,
  letterGrade,
  calculateAudit,
} = calculator

export const assert: ScorecardCalculator['assert'] = calculator.assert
export const validateAudit: ScorecardCalculator['validateAudit'] = calculator.validateAudit
