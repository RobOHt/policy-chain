import { describe, expect, it } from 'vitest';
import { comparePipelines } from '../src/engine/compare';
import { runPolicyChain } from '../src/engine/graphKr';
import { runFullEvaluation } from '../eval/run-eval';

describe('PolicyChain Dependency-Graph KR & Abstention Engine', () => {
  it('resolves OPCF 49 DCPD opt-out chain and beats Naive RAG', () => {
    const cmp = comparePipelines(
      'My client signed OPCF 49 to waive DCPD on a financed SUV and was rear-ended at 0% fault. Can they claim from the at-fault driver\'s insurer?',
      '2026-09-15',
    );
    expect(cmp.policyChain.verdict).toBe('ANSWERABLE');
    expect(cmp.policyChain.answerHeadline).toMatch(/no\s+recovery/i);
    const ids = cmp.policyChain.retrievedClauses.map((r) => r.clause.id);
    expect(ids).toEqual(expect.arrayContaining(['OPCF49-1', 'OPCF49-2', 'OAP1-6.1', 'OPCF23A-1']));
  });

  it('flips SABS Income Replacement answer across July 1, 2026', () => {
    const pre = runPolicyChain(
      'Does a brand-new Ontario auto policy automatically include Income Replacement?',
      '2026-05-01',
    );
    const post = runPolicyChain(
      'Does a brand-new Ontario auto policy automatically include Income Replacement?',
      '2026-09-01',
    );
    expect(pre.retrievedClauses.map((r) => r.clause.id)).toContain('SABS-PRE-2026');
    expect(post.retrievedClauses.map((r) => r.clause.id)).toContain('OAP1-4.1.1');
    expect(post.retrievedClauses.map((r) => r.clause.id)).not.toContain('SABS-PRE-2026');
  });

  it('catches OPCF 28A Excluded Driver bar inside OPCF 27 rental cars', () => {
    const res = runPolicyChain(
      'Can an excluded driver on OPCF 28A drive a rental car covered by OPCF 27 in Ontario?',
      '2026-09-15',
    );
    expect(res.answerHeadline).toMatch(/no.*opcf\s*27/i);
    expect(res.retrievedClauses.map((r) => r.clause.id)).toEqual(
      expect.arrayContaining(['OPCF28A-1', 'OPCF27-4']),
    );
  });

  it('abstains cleanly on Ontario homeowners overland water & private carrier appetite', () => {
    const home = runPolicyChain(
      'My client in Ontario had street rainwater flood their basement. Does homeowners cover it or do they need overland water?',
      '2026-09-15',
    );
    expect(home.verdict).toBe('ABSTAIN_OUT_OF_CORPUS');
    expect(home.contextTokens).toBe(0);
    expect(home.missingDocumentNeeded).toMatch(/homeowners/i);

    const carrier = runPolicyChain(
      'Will Intact accept a driver with 3 speeding tickets and what is the monthly quote?',
      '2026-09-15',
    );
    expect(carrier.verdict).toBe('ABSTAIN_OUT_OF_CORPUS');
  });

  it('passes 100% of the 100-case retrieval benchmark and 15-case E&O suite with PolicyChain outperforming Naive RAG', () => {
    const report = runFullEvaluation();
    const naive = report.aggregates.find((a) => a.mode === 'naive_rag')!;
    const pc = report.aggregates.find((a) => a.mode === 'policy_chain')!;

    expect(pc.accuracyPct).toBe(100);
    expect(pc.accuracyPct).toBeGreaterThan(naive.accuracyPct + 40);
    expect(pc.falseConfidentAbstainRatePct).toBe(0);
    expect(naive.falseConfidentAbstainRatePct).toBe(100);
    expect(pc.avgContextTokensAnswerable).toBeLessThan(naive.avgContextTokensAnswerable);
    expect(report.eoSummary.passed).toBe(report.eoSummary.total);
  });
});
