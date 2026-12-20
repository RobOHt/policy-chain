import type { ClauseNode, CoverageFamily, PolicyEdge } from '../corpus/types';

export type SufficiencyVerdict =
  | 'ANSWERABLE'
  | 'CONDITIONAL_MISSING_FACTS'
  | 'ABSTAIN_OUT_OF_CORPUS';

export type PipelineMode =
  | 'naive_rag'
  | 'bm25_rerank'
  | 'graph_kr_no_gate'
  | 'policy_chain';

export interface RouteDecision {
  jurisdiction: 'ON' | 'OTHER_PROVINCE' | 'OTHER_COUNTRY';
  detectedJurisdictionLabel: string;
  lineOfBusiness: 'auto' | 'property' | 'commercial_specialty' | 'unknown';
  effectiveDate: string;
  dateSource: 'question_explicit' | 'selected_policy_date';
  explicitForms: string[];
  detectedFamilies: CoverageFamily[];
  outOfCorpusReason: string | null;
  missingDocumentNeeded: string | null;
  missingFactPrompts: string[];
  /** True when the question touches a Take-All-Comers regulatory rule even if mentioning a carrier */
  isTakeAllComersRule: boolean;
}

export interface RetrievedClauseStep {
  clause: ClauseNode;
  reason: 'seed' | 'graph_hop' | 'bm25_rank';
  score: number;
  viaEdge?: PolicyEdge;
}

export interface PipelineResult {
  mode: PipelineMode;
  verdict: SufficiencyVerdict;
  answerHeadline: string;
  answerBody: string;
  keyConclusions: string[];
  retrievedClauses: RetrievedClauseStep[];
  traversedEdges: PolicyEdge[];
  route?: RouteDecision;
  missingDocumentNeeded?: string | null;
  missingFacts?: string[];
  contextTokens: number;
  latencyMs: number;
}

export interface ComparisonResult {
  question: string;
  policyDate: string;
  naive: PipelineResult;
  policyChain: PipelineResult;
  missedClauseIds: string[];
  tokenDelta: number;
  tokenSavingsPct: number;
  naiveFailureTags: string[];
}
