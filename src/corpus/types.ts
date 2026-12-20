export type DocType =
  | 'policy_wording'
  | 'endorsement'
  | 'regulation'
  | 'bulletin';

export type CoverageFamily =
  | 'dcpd'
  | 'excluded_driver'
  | 'non_owned_rental'
  | 'sabs_accident_benefits'
  | 'transportation_replacement'
  | 'depreciation_waiver'
  | 'uninsured_family_protection'
  | 'suspension_reinstatement'
  | 'lienholder'
  | 'electronics_limit'
  | 'tort_deductible_indexation'
  | 'rideshare_commercial_use'
  | 'newly_acquired_substitute'
  | 'reporting_material_change'
  | 'take_all_comers'
  | 'territory_limits';

export type EdgeRelation =
  | 'overrides'
  | 'extends'
  | 'restricts'
  | 'requires_written_consent'
  | 'depends_on'
  | 'supersedes_by_date'
  | 'interacts_with';

export interface ClauseNode {
  id: string;
  docId: string;
  docTitle: string;
  docType: DocType;
  formCode: string;
  section: string;
  title: string;
  jurisdiction: 'ON';
  lineOfBusiness: 'auto';
  coverageFamily: CoverageFamily;
  /** ISO date YYYY-MM-DD inclusive start, null if longstanding prior to 2024 */
  effectiveFrom: string | null;
  /** ISO date YYYY-MM-DD inclusive end, null if currently in force */
  effectiveUntil: string | null;
  /** Direct verbatim excerpt verified from the official FSRA PDF or webpage */
  verbatimQuote: string;
  /** Plain operational rule distilled directly from the verbatim quote */
  ruleSummary: string;
  /** Key concrete conditions or limits enforced by this clause */
  keyFacts: string[];
  /** Official FSRA page URL verified live on 2026-12-20 */
  sourceUrl: string;
  /** Official FSRA PDF download URL when applicable */
  pdfUrl?: string;
  /** Keywords & synonyms for lexical retrieval baseline */
  keywords: string[];
  /** Approximate token count of the full source section chunk in naive RAG */
  naiveChunkTokens: number;
}

export interface PolicyEdge {
  id: string;
  from: string;
  to: string;
  relation: EdgeRelation;
  label: string;
  /** Condition under which this dependency edge fires */
  condition: string;
}

export interface SourceDocumentMeta {
  docId: string;
  formCode: string;
  title: string;
  docType: DocType;
  edition: string;
  sourceUrl: string;
  pdfUrl?: string;
  fetchedAt: string;
}
