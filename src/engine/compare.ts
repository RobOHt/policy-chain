import { runPolicyChain } from './graphKr';
import { runNaiveRag } from './naiveRag';
import type { ComparisonResult } from './types';

export function comparePipelines(question: string, policyDate: string): ComparisonResult {
  const naive = runNaiveRag(question, 3);
  const policyChain = runPolicyChain(question, policyDate, { enableSufficiencyGate: true });

  const naiveIds = new Set(naive.retrievedClauses.map((r) => r.clause.id));
  const chainIds = policyChain.retrievedClauses.map((r) => r.clause.id);
  const missedClauseIds = chainIds.filter((id) => !naiveIds.has(id));

  const naiveFailureTags: string[] = [];
  if (policyChain.verdict === 'ABSTAIN_OUT_OF_CORPUS') {
    naiveFailureTags.push('False-confident answer on out-of-corpus question (E&O risk)');
  }
  if (missedClauseIds.length > 0) {
    naiveFailureTags.push(
      `Missed ${missedClauseIds.length} required clause${missedClauseIds.length > 1 ? 's' : ''}: ${missedClauseIds.join(', ')}`,
    );
  }
  const naiveTop = naive.retrievedClauses[0]?.clause;
  if (
    policyChain.route &&
    naiveTop &&
    ((naiveTop.effectiveUntil && policyChain.route.effectiveDate > naiveTop.effectiveUntil) ||
      (naiveTop.effectiveFrom && policyChain.route.effectiveDate < naiveTop.effectiveFrom))
  ) {
    naiveFailureTags.push(
      `Stale/wrong effective-date wording ranked #1 (${naiveTop.formCode}) for ${policyChain.route.effectiveDate}`,
    );
  }
  if (
    policyChain.verdict !== 'ABSTAIN_OUT_OF_CORPUS' &&
    policyChain.traversedEdges.some((e) => e.relation === 'overrides') &&
    naiveTop?.docType === 'policy_wording'
  ) {
    naiveFailureTags.push('Ranked base policy wording #1 above overriding endorsement');
  }

  const tokenDelta = naive.contextTokens - policyChain.contextTokens;
  const tokenSavingsPct =
    naive.contextTokens > 0
      ? Math.round(((naive.contextTokens - policyChain.contextTokens) / naive.contextTokens) * 100)
      : 0;

  return {
    question,
    policyDate,
    naive,
    policyChain,
    missedClauseIds,
    tokenDelta,
    tokenSavingsPct,
    naiveFailureTags,
  };
}
