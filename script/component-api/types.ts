import type {AuthoredDocsPropInfo} from '../../packages/doc-gen/src/types.ts'

export type Verdict = 'PASS' | 'GAP' | 'N/A' | 'UNRESOLVED' | 'NOT MEASURED'

export interface CheckRow {
  id: string
  verdict: Verdict
  evidence: string
  reason?: string
}

export interface ComponentPart {
  name: string
}

export interface ComponentProp extends AuthoredDocsPropInfo {
  docsType?: string
}

export interface ComponentEntry {
  name: string
  props: Array<ComponentProp>
}

export interface DocsMetadata {
  name: string
  importPath?: string
  status?: string
  props?: Array<AuthoredDocsPropInfo>
  subcomponents?: Array<{name: string; props?: Array<AuthoredDocsPropInfo>}>
}

export interface ComponentDocs {
  file: string
  docs: DocsMetadata
  entries: Array<ComponentEntry>
}
