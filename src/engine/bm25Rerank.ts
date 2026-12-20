import { scoreBm25 } from './naiveRag';
import type { PipelineResult, RetrievedClauseStep } from './types';

/**
 * Baseline B: BM25 Top-6 followed by lexical phrase + form-code reranking to Top-3.
 * Still has NO structured dependency graph traversal, NO effective-date filtering, and NO abstention gate.
 */
export function runBm25Rerank(question: string, topK = 3): PipelineResult {
  const t0 = performance.now();
  const qLower = question.toLowerCase();
  const candidates = scoreBm25(question).slice(0, 6);

  const reranked = candidates
    .map((item) => {
      let bonus = 0;
      const formNorm = item.clause.formCode.toLowerCase();
      if (qLower.includes(formNorm) || qLower.includes(formNorm.replace(/\s+/g, ''))) {
        bonus += 4.5;
      }
      for (const kw of item.clause.keywords) {
        if (kw.includes(' ') && qLower.includes(kw.toLowerCase())) {
          bonus += 1.6;
        }
      }
      return {
        clause: item.clause,
        score: item.score + bonus,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  const retrievedClauses: RetrievedClauseStep[] = reranked.map((r) => ({
    clause: r.clause,
    reason: 'bm25_rank',
    score: Number(r.score.toFixed(3)),
  }));

  const primary = reranked[0]?.clause;
  const contextTokens = reranked.reduce((sum, r) => sum + r.clause.naiveChunkTokens, 0);

  return {
    mode: 'bm25_rerank',
    verdict: 'ANSWERABLE',
    answerHeadline: primary
      ? `Reranked top match ${primary.formCode} (${primary.section}): ${primary.title}`
      : 'No matching chunk found.',
    answerBody: primary
      ? `${primary.ruleSummary} (Lexical rerank over top-6 BM25 chunks without cross-document graph traversal or abstention gating.)`
      : 'No relevant text found.',
    keyConclusions: reranked
      .filter((r) => r.score > 0)
      .slice(0, 2)
      .map((r) => `${r.clause.formCode} (${r.clause.section}): ${r.clause.keyFacts[0]}`),
    retrievedClauses,
    traversedEdges: [],
    contextTokens,
    latencyMs: Number(Math.max(0.1, performance.now() - t0).toFixed(2)),
  };
}
