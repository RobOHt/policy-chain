import fs from 'node:fs';
import path from 'node:path';
import { runBm25Rerank } from '../src/engine/bm25Rerank';
import { runPolicyChain } from '../src/engine/graphKr';
import { runNaiveRag } from '../src/engine/naiveRag';
import type { PipelineMode, PipelineResult } from '../src/engine/types';
import { runBindEoAudit } from '../src/eo/checker';
import { EO_EVAL_CASES, RETRIEVAL_EVAL_CASES, type EvalCategory, type RetrievalEvalCase } from './cases';

interface CaseEvalOutcome {
  passed: boolean;
  verdictCorrect: boolean;
  clauseRecall: number;
  forbiddenTopHit: boolean;
  answerPatternMatch: boolean;
  retrievedIds: string[];
  topClauseId: string | null;
  verdict: PipelineResult['verdict'];
  contextTokens: number;
  latencyMs: number;
  failureReasons: string[];
}

interface PipelineAggregate {
  mode: PipelineMode;
  label: string;
  totalCases: number;
  passedCases: number;
  accuracyPct: number;
  answerableAccuracyPct: number;
  abstentionAccuracyPct: number;
  falseConfidentAbstainRatePct: number;
  avgMultiDocRecallPct: number;
  avgContextTokensAnswerable: number;
  byCategory: Record<EvalCategory, { passed: number; total: number; pct: number }>;
}

function evaluatePipelineOnCase(c: RetrievalEvalCase, res: PipelineResult): CaseEvalOutcome {
  const retrievedIds = res.retrievedClauses.map((r) => r.clause.id);
  const retrievedSet = new Set(retrievedIds);
  const topClauseId = retrievedIds[0] ?? null;

  const actualBucket =
    res.verdict === 'ABSTAIN_OUT_OF_CORPUS' ? 'ABSTAIN_OUT_OF_CORPUS' : 'ANSWERABLE';
  const verdictCorrect = actualBucket === c.expectedVerdict;

  const failureReasons: string[] = [];
  if (!verdictCorrect) {
    failureReasons.push(`Expected ${c.expectedVerdict}, got ${actualBucket}`);
  }

  let clauseRecall = 1;
  if (c.expectedVerdict === 'ANSWERABLE' && c.requiredClauseIds.length > 0) {
    const hits = c.requiredClauseIds.filter((id) => retrievedSet.has(id)).length;
    clauseRecall = hits / c.requiredClauseIds.length;
    if (clauseRecall < 1) {
      const missing = c.requiredClauseIds.filter((id) => !retrievedSet.has(id));
      failureReasons.push(`Missed required clauses: ${missing.join(', ')}`);
    }
  }

  const forbiddenTopHit = Boolean(
    topClauseId && c.forbiddenTopClauseIds?.includes(topClauseId),
  );
  if (forbiddenTopHit) {
    failureReasons.push(`Ranked superseded/base clause #1: ${topClauseId}`);
  }

  let answerPatternMatch = true;
  if (c.expectedVerdict === 'ANSWERABLE' && c.expectedAnswerPattern) {
    const combinedText = `${res.answerHeadline} ${res.answerBody} ${res.keyConclusions.join(' ')}`;
    answerPatternMatch = c.expectedAnswerPattern.test(combinedText);
    if (!answerPatternMatch) {
      failureReasons.push(`Answer text missed expected statutory conclusion`);
    }
  }

  const passed =
    verdictCorrect &&
    (c.expectedVerdict === 'ABSTAIN_OUT_OF_CORPUS' ||
      (clauseRecall === 1 && !forbiddenTopHit && answerPatternMatch));

  return {
    passed,
    verdictCorrect,
    clauseRecall: Number(clauseRecall.toFixed(3)),
    forbiddenTopHit,
    answerPatternMatch,
    retrievedIds,
    topClauseId,
    verdict: res.verdict,
    contextTokens: res.contextTokens,
    latencyMs: res.latencyMs,
    failureReasons,
  };
}

const PIPELINES: Array<{
  mode: PipelineMode;
  label: string;
  run: (q: string, d: string) => PipelineResult;
}> = [
  { mode: 'naive_rag', label: 'Naive Top-K RAG (BM25)', run: (q) => runNaiveRag(q, 3) },
  { mode: 'bm25_rerank', label: 'BM25 + Lexical Rerank', run: (q) => runBm25Rerank(q, 3) },
  {
    mode: 'graph_kr_no_gate',
    label: 'Dependency-Graph KR (No Abstention Gate)',
    run: (q, d) => runPolicyChain(q, d, { enableSufficiencyGate: false }),
  },
  {
    mode: 'policy_chain',
    label: 'PolicyChain (Graph KR + Sufficiency Gate)',
    run: (q, d) => runPolicyChain(q, d, { enableSufficiencyGate: true }),
  },
];

const CATEGORIES: EvalCategory[] = [
  'single_hop',
  'multi_doc_override',
  'date_reform_2026_2027',
  'abstention_out_of_corpus',
  'blind_colloquial',
];

export function runFullEvaluation() {
  const perCase: Array<{
    id: string;
    category: EvalCategory;
    question: string;
    policyDate: string;
    expectedVerdict: RetrievalEvalCase['expectedVerdict'];
    requiredClauseIds: string[];
    note: string;
    results: Record<PipelineMode, CaseEvalOutcome>;
  }> = [];

  for (const c of RETRIEVAL_EVAL_CASES) {
    const results = {} as Record<PipelineMode, CaseEvalOutcome>;
    for (const p of PIPELINES) {
      const res = p.run(c.question, c.policyDate);
      results[p.mode] = evaluatePipelineOnCase(c, res);
    }
    perCase.push({
      id: c.id,
      category: c.category,
      question: c.question,
      policyDate: c.policyDate,
      expectedVerdict: c.expectedVerdict,
      requiredClauseIds: c.requiredClauseIds,
      note: c.note,
      results,
    });
  }

  const aggregates: PipelineAggregate[] = PIPELINES.map((p) => {
    const outcomes = perCase.map((row) => ({ row, out: row.results[p.mode] }));
    const totalCases = outcomes.length;
    const passedCases = outcomes.filter((x) => x.out.passed).length;

    const answerable = outcomes.filter((x) => x.row.expectedVerdict === 'ANSWERABLE');
    const abstains = outcomes.filter((x) => x.row.expectedVerdict === 'ABSTAIN_OUT_OF_CORPUS');
    const multiDoc = answerable.filter((x) => x.row.requiredClauseIds.length >= 2);

    const answerablePassed = answerable.filter((x) => x.out.passed).length;
    const abstainPassed = abstains.filter((x) => x.out.passed).length;
    const falseConfident = abstains.filter((x) => !x.out.verdictCorrect).length;

    const avgMultiDocRecall =
      multiDoc.reduce((sum, x) => sum + x.out.clauseRecall, 0) / Math.max(1, multiDoc.length);
    const avgTokens =
      answerable.reduce((sum, x) => sum + x.out.contextTokens, 0) / Math.max(1, answerable.length);

    const byCategory = {} as PipelineAggregate['byCategory'];
    for (const cat of CATEGORIES) {
      const slice = outcomes.filter((x) => x.row.category === cat);
      const passed = slice.filter((x) => x.out.passed).length;
      byCategory[cat] = {
        passed,
        total: slice.length,
        pct: Number(((passed / Math.max(1, slice.length)) * 100).toFixed(1)),
      };
    }

    return {
      mode: p.mode,
      label: p.label,
      totalCases,
      passedCases,
      accuracyPct: Number(((passedCases / Math.max(1, totalCases)) * 100).toFixed(1)),
      answerableAccuracyPct: Number(
        ((answerablePassed / Math.max(1, answerable.length)) * 100).toFixed(1),
      ),
      abstentionAccuracyPct: Number(
        ((abstainPassed / Math.max(1, abstains.length)) * 100).toFixed(1),
      ),
      falseConfidentAbstainRatePct: Number(
        ((falseConfident / Math.max(1, abstains.length)) * 100).toFixed(1),
      ),
      avgMultiDocRecallPct: Number((avgMultiDocRecall * 100).toFixed(1)),
      avgContextTokensAnswerable: Math.round(avgTokens),
      byCategory,
    };
  });

  // Bind-Time E&O Audit Suite
  const eoResults = EO_EVAL_CASES.map((ec) => {
    const res = runBindEoAudit(ec.transcript, ec.schedule);
    const foundIds = new Set(res.findings.map((f) => f.id));
    const missingFindings = ec.requiredFindingIds.filter((id) => !foundIds.has(id));
    const statusMatch = res.overallStatus === ec.expectedStatus;
    const passed = statusMatch && missingFindings.length === 0;
    return {
      id: ec.id,
      title: ec.title,
      expectedStatus: ec.expectedStatus,
      actualStatus: res.overallStatus,
      foundIds: Array.from(foundIds),
      missingFindings,
      passed,
    };
  });

  const eoPassed = eoResults.filter((r) => r.passed).length;

  return {
    generatedAt: new Date().toISOString(),
    totalRetrievalCases: RETRIEVAL_EVAL_CASES.length,
    totalEoCases: EO_EVAL_CASES.length,
    aggregates,
    eoSummary: {
      passed: eoPassed,
      total: eoResults.length,
      pct: Number(((eoPassed / Math.max(1, eoResults.length)) * 100).toFixed(1)),
      cases: eoResults,
    },
    perCase,
  };
}

function writeMarkdownReport(report: ReturnType<typeof runFullEvaluation>): string {
  const lines: string[] = [
    '# PolicyChain Evaluation Report',
    '',
    `Generated: ${report.generatedAt}`,
    `Total cases: ${report.totalRetrievalCases} retrieval & abstention cases + ${report.totalEoCases} bind-time E&O audit cases (${report.totalRetrievalCases + report.totalEoCases} total).`,
    '',
    '## Pipeline Comparison',
    '',
    '| Pipeline | Overall Accuracy | Answerable Acc | Abstention Acc | False-Confident Rate | Multi-Doc Recall | Avg Context Tokens |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const a of report.aggregates) {
    lines.push(
      `| ${a.label} | ${a.passedCases}/${a.totalCases} (${a.accuracyPct}%) | ${a.answerableAccuracyPct}% | ${a.abstentionAccuracyPct}% | ${a.falseConfidentAbstainRatePct}% | ${a.avgMultiDocRecallPct}% | ${a.avgContextTokensAnswerable} |`,
    );
  }

  lines.push(
    '',
    '## Breakdown by Category',
    '',
    '| Category | Naive Top-K RAG | BM25 + Rerank | Graph KR (No Gate) | PolicyChain (Full) |',
    '| --- | ---: | ---: | ---: | ---: |',
  );

  const byMode = Object.fromEntries(report.aggregates.map((a) => [a.mode, a]));
  for (const cat of CATEGORIES) {
    const n = byMode.naive_rag.byCategory[cat];
    const r = byMode.bm25_rerank.byCategory[cat];
    const g = byMode.graph_kr_no_gate.byCategory[cat];
    const f = byMode.policy_chain.byCategory[cat];
    lines.push(
      `| ${cat} | ${n.passed}/${n.total} (${n.pct}%) | ${r.passed}/${r.total} (${r.pct}%) | ${g.passed}/${g.total} (${g.pct}%) | ${f.passed}/${f.total} (${f.pct}%) |`,
    );
  }

  lines.push(
    '',
    '## Bind-Time E&O Pre-Check Suite',
    '',
    `Passed: **${report.eoSummary.passed}/${report.eoSummary.total} (${report.eoSummary.pct}%)**`,
    '',
  );

  return lines.join('\n');
}

const isCli = process.argv[1]?.endsWith('run-eval.ts');
if (isCli) {
  const report = runFullEvaluation();
  const root = process.cwd();
  const jsonOut = path.join(root, 'web', 'public', 'eval-report.json');
  const mdOut = path.join(root, 'docs', 'eval', 'report.md');
  fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
  fs.mkdirSync(path.dirname(mdOut), { recursive: true });
  fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2), 'utf-8');
  fs.writeFileSync(mdOut, writeMarkdownReport(report), 'utf-8');

  console.log('\n=== PolicyChain Benchmark Summary ===');
  for (const a of report.aggregates) {
    console.log(
      `${a.label.padEnd(44)} | ${String(a.passedCases).padStart(3)}/${a.totalCases} (${String(a.accuracyPct).padStart(5)}%) | Multi-doc recall: ${String(a.avgMultiDocRecallPct).padStart(5)}% | False-confident: ${String(a.falseConfidentAbstainRatePct).padStart(5)}% | Tokens: ${a.avgContextTokensAnswerable}`,
    );
  }
  console.log(
    `Bind-Time E&O Pre-Check                      | ${String(report.eoSummary.passed).padStart(3)}/${report.eoSummary.total} (${report.eoSummary.pct}%)`,
  );

  const pc = report.aggregates.find((a) => a.mode === 'policy_chain')!;
  if (pc.passedCases < pc.totalCases || report.eoSummary.passed < report.eoSummary.total) {
    console.error('\nFAILING CASES FOR POLICY_CHAIN:');
    for (const row of report.perCase) {
      if (!row.results.policy_chain.passed) {
        console.error(
          `  ${row.id} (${row.category}): ${row.results.policy_chain.failureReasons.join(' ; ')}`,
        );
      }
    }
    for (const ec of report.eoSummary.cases) {
      if (!ec.passed) {
        console.error(
          `  ${ec.id}: expected ${ec.expectedStatus} got ${ec.actualStatus}, missing=${ec.missingFindings.join(',')}`,
        );
      }
    }
    process.exit(1);
  }
}
