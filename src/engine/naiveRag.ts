import { CLAUSES } from '../corpus/clauses';
import type { ClauseNode } from '../corpus/types';
import type { PipelineResult, RetrievedClauseStep } from './types';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'into',
  'and', 'or', 'if', 'it', 'its', 'my', 'our', 'your', 'their', 'they',
  'them', 'this', 'that', 'these', 'those', 'can', 'does', 'do', 'did',
  'will', 'would', 'should', 'could', 'has', 'have', 'had', 'not', 'no',
  'but', 'still', 'what', 'when', 'where', 'who', 'which', 'how', 'about',
  'client', 'ontario', 'policy', 'insurance', 'insurer', 'car', 'auto',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.$/-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function buildDocText(c: ClauseNode): string {
  // Naive RAG indexes flat document text only (title + section + verbatim quote), without graph metadata
  return `${c.formCode} ${c.section} ${c.title} ${c.verbatimQuote}`;
}

const DOC_TOKENS = CLAUSES.map((c) => tokenize(buildDocText(c)));
const AVG_DOC_LEN =
  DOC_TOKENS.reduce((acc, toks) => acc + toks.length, 0) / Math.max(1, DOC_TOKENS.length);

const DOC_FREQ = new Map<string, number>();
for (const toks of DOC_TOKENS) {
  for (const t of new Set(toks)) {
    DOC_FREQ.set(t, (DOC_FREQ.get(t) ?? 0) + 1);
  }
}

export function scoreBm25(query: string): Array<{ clause: ClauseNode; score: number }> {
  const qTokens = tokenize(query);
  const N = CLAUSES.length;
  const k1 = 1.2;
  const b = 0.75;

  const scored = CLAUSES.map((clause, idx) => {
    const dTokens = DOC_TOKENS[idx];
    const tfMap = new Map<string, number>();
    for (const t of dTokens) {
      tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    }
    let score = 0;
    for (const qt of qTokens) {
      const tf = tfMap.get(qt) ?? 0;
      if (tf === 0) continue;
      const df = DOC_FREQ.get(qt) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = tf + k1 * (1 - b + b * (dTokens.length / AVG_DOC_LEN));
      score += idf * ((tf * (k1 + 1)) / denom);
    }
    return { clause, score };
  });

  scored.sort((a, bItem) => bItem.score - a.score);
  return scored;
}

export function runNaiveRag(question: string, topK = 3): PipelineResult {
  const t0 = performance.now();
  const ranked = scoreBm25(question);
  const top = ranked.slice(0, topK);

  const retrievedClauses: RetrievedClauseStep[] = top.map((r) => ({
    clause: r.clause,
    reason: 'bm25_rank',
    score: Number(r.score.toFixed(3)),
  }));

  const primary = top[0]?.clause;
  const contextTokens = top.reduce((sum, r) => sum + r.clause.naiveChunkTokens, 0);

  // Naive RAG always produces a confident answer from its #1 lexical chunk with no date/override/abstention check
  const answerHeadline = primary
    ? `Based on ${primary.formCode} (${primary.section}): ${primary.title}`
    : 'No matching text chunk found.';

  const answerBody = primary
    ? `${primary.ruleSummary} (Generated directly from top-${topK} lexical chunk without checking cross-document endorsement overrides, policy effective-date reforms, or corpus scope.)`
    : 'Unable to retrieve relevant chunks.';

  const keyConclusions = top
    .filter((r) => r.score > 0)
    .slice(0, 2)
    .map((r) => `${r.clause.formCode} (${r.clause.section}): ${r.clause.keyFacts[0]}`);

  const latencyMs = Number(Math.max(0.1, performance.now() - t0).toFixed(2));

  return {
    mode: 'naive_rag',
    verdict: 'ANSWERABLE',
    answerHeadline,
    answerBody,
    keyConclusions,
    retrievedClauses,
    traversedEdges: [],
    contextTokens,
    latencyMs,
  };
}
