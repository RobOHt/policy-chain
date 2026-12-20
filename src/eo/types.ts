import type { ClauseNode } from '../corpus/types';

export type EoSeverity = 'CRITICAL' | 'HIGH' | 'WARNING' | 'CLEAR';

export interface BindSchedule {
  policyEffectiveDate: string;
  isRenewal: boolean;
  isFinancedOrLeased: boolean;
  hasCollisionOrAllPerils: boolean;
  hasOpcf49OptOut: boolean;
  hasOpcf49SignedForm: boolean;
  hasOpcf28aExcludedDriver: boolean;
  hasOpcf28aBothSignatures: boolean;
  hasOpcf27NonOwned: boolean;
  hasOpcf20RentalReplacement: boolean;
  hasOpcf43DepreciationWaiver: boolean;
  hasOpcf38ElectronicsScheduled: boolean;
  hasOptionalSabsIncomeReplacement: boolean;
  hasWrittenSabsDeclination: boolean;
  hasCommercialOrRideshareEndorsement: boolean;
  hasOpcf16Suspension: boolean;
  hasOpcf17Reinstatement: boolean;
}

export interface EoFinding {
  id: string;
  severity: EoSeverity;
  title: string;
  transcriptEvidence: string;
  bindMismatch: string;
  requiredAction: string;
  governingClauses: ClauseNode[];
}

export interface EoAuditResult {
  overallStatus: 'BLOCK_BIND' | 'REVIEW_BEFORE_BIND' | 'CLEAR_TO_BIND';
  criticalCount: number;
  highCount: number;
  warningCount: number;
  findings: EoFinding[];
  checkedRuleCount: number;
}

export interface EoScenarioPreset {
  id: string;
  title: string;
  subtitle: string;
  channel: 'Voice Call Transcript' | 'SMS / iMessage Thread' | 'Email Submission';
  transcript: string;
  schedule: BindSchedule;
}
