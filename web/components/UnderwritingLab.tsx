import { useMemo, useState } from 'react';
import { comparePipelines } from '../../src/engine/compare';
import { QUESTION_PRESETS } from '../../src/presets/questions';

const DATE_QUICK_PICKS = [
  { label: 'Pre-Reform (May 2026)', date: '2026-05-15' },
  { label: 'Post-July 1 (Sep 2026)', date: '2026-09-15' },
  { label: '2027 Indexation (Jan 2027)', date: '2027-01-15' },
];

export function UnderwritingLab() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(QUESTION_PRESETS[0].id);
  const [question, setQuestion] = useState<string>(QUESTION_PRESETS[0].question);
  const [policyDate, setPolicyDate] = useState<string>(QUESTION_PRESETS[0].defaultPolicyDate);
  const [expandedQuotes, setExpandedQuotes] = useState<Record<string, boolean>>({});

  const activePreset = QUESTION_PRESETS.find((p) => p.id === selectedPresetId);

  const comparison = useMemo(
    () => comparePipelines(question, policyDate),
    [question, policyDate],
  );

  const toggleQuote = (key: string) => {
    setExpandedQuotes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectPreset = (id: string) => {
    const p = QUESTION_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setSelectedPresetId(id);
    setQuestion(p.question);
    setPolicyDate(p.defaultPolicyDate);
  };

  const { naive, policyChain, missedClauseIds, tokenSavingsPct, naiveFailureTags } = comparison;

  const verdictBadge =
    policyChain.verdict === 'ABSTAIN_OUT_OF_CORPUS' ? (
      <span className="badge badge-purple">ABSTAIN · Out of Corpus</span>
    ) : policyChain.verdict === 'CONDITIONAL_MISSING_FACTS' ? (
      <span className="badge badge-amber">CONDITIONAL · Verify Missing Fact</span>
    ) : (
      <span className="badge badge-green">ANSWERABLE · Grounded Chain</span>
    );

  return (
    <div>
      <section className="card">
        <h2>Ask an Ontario Personal Lines Underwriting Question</h2>
        <p className="muted">
          Compare flat top-3 BM25 retrieval (Naive RAG) against PolicyChain&apos;s pre-search
          router, effective-date filter, typed dependency-graph traversal, and missing-answer
          abstention gate.
        </p>

        <div className="preset-strip" role="group" aria-label="Example underwriting questions">
          {QUESTION_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`preset-btn ${selectedPresetId === p.id ? 'active' : ''}`}
              onClick={() => handleSelectPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="query-controls">
          <div>
            <textarea
              aria-label="Underwriting question"
              className="query-input"
              value={question}
              onChange={(e) => {
                setSelectedPresetId('');
                setQuestion(e.target.value);
              }}
              placeholder="Ask about OPCF 49, July 1 2026 SABS, OPCF 28A/27, ridesharing, 2027 tort deductibles, or test an out-of-corpus question..."
            />
            {activePreset && (
              <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
                <strong>Why this breaks Naive RAG:</strong> {activePreset.whyHardForNaiveRag}
              </p>
            )}
          </div>

          <div className="date-panel">
            <label htmlFor="policy-date">Policy Effective Date</label>
            <input
              id="policy-date"
              type="date"
              value={policyDate}
              onChange={(e) => setPolicyDate(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: 6,
                border: '1px solid var(--border-strong)',
                fontFamily: 'inherit',
              }}
            />
            <div className="date-quick-row">
              {DATE_QUICK_PICKS.map((d) => (
                <button
                  key={d.date}
                  type="button"
                  className={`chip-btn ${policyDate === d.date ? 'active' : ''}`}
                  onClick={() => setPolicyDate(d.date)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="split-grid">
        {/* LEFT COLUMN: NAIVE RAG */}
        <section className="card">
          <div className="col-header">
            <div>
              <h3 style={{ margin: 0 }}>Baseline: Naive Top-3 RAG (Flat BM25)</h3>
              <span className="muted">No routing · No override graph · No abstention gate</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="badge badge-neutral">{naive.contextTokens} ctx tokens</span>
              <span className={`badge ${naiveFailureTags.length > 0 ? 'badge-red' : 'badge-green'}`}>
                {naiveFailureTags.length > 0
                  ? `${naiveFailureTags.length} Failure${naiveFailureTags.length > 1 ? 's' : ''}`
                  : 'Aligned'}
              </span>
            </div>
          </div>

          {naiveFailureTags.length > 0 && (
            <div className="alert-list">
              {naiveFailureTags.map((tag) => (
                <div key={tag} className="alert-item">
                  <strong>Naive RAG Risk:</strong> {tag}
                </div>
              ))}
            </div>
          )}

          <p className="answer-headline">{naive.answerHeadline}</p>
          <p className="answer-body">{naive.answerBody}</p>

          <h4 style={{ fontSize: 12.5, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 8 }}>
            Top-3 Flat Chunks Retrieved ({naive.contextTokens} tokens)
          </h4>
          {naive.retrievedClauses.map((step, i) => (
            <div key={step.clause.id} className="clause-card">
              <div className="clause-card-head">
                <div>
                  <span className="clause-id">
                    #{i + 1} · {step.clause.id}
                  </span>{' '}
                  <strong style={{ fontSize: 13 }}>{step.clause.formCode}</strong>{' '}
                  <span className="muted">({step.clause.section})</span>
                </div>
                <span className="badge badge-neutral">
                  BM25 {step.score} · {step.clause.naiveChunkTokens} tok
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{step.clause.title}</div>
            </div>
          ))}
        </section>

        {/* RIGHT COLUMN: POLICYCHAIN KR */}
        <section className="card">
          <div className="col-header">
            <div>
              <h3 style={{ margin: 0 }}>PolicyChain: Dependency-Graph KR + Gate</h3>
              <span className="muted">Router · Date filter · Override traversal · Abstention</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {verdictBadge}
              <span className="badge badge-blue">
                {policyChain.contextTokens} tok
                {tokenSavingsPct > 0 ? ` (-${tokenSavingsPct}%)` : ''}
              </span>
            </div>
          </div>

          {policyChain.route && (
            <div className="router-strip">
              <span className="badge badge-neutral">
                Jurisdiction: {policyChain.route.detectedJurisdictionLabel}
              </span>
              <span className="badge badge-neutral">
                LoB: {policyChain.route.lineOfBusiness}
              </span>
              <span className="badge badge-neutral">
                Effective: {policyChain.route.effectiveDate} (
                {policyChain.route.dateSource === 'question_explicit' ? 'from query' : 'policy date'})
              </span>
              {policyChain.route.explicitForms.map((f) => (
                <span key={f} className="badge badge-blue">
                  Form: {f}
                </span>
              ))}
            </div>
          )}

          <p className="answer-headline">{policyChain.answerHeadline}</p>
          <p className="answer-body">{policyChain.answerBody}</p>

          <ul className="conclusions">
            {policyChain.keyConclusions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          {policyChain.missingFacts && policyChain.missingFacts.length > 0 && (
            <div className="alert-list">
              {policyChain.missingFacts.map((mf) => (
                <div key={mf} className="alert-item amber">
                  <strong>Broker Check Needed:</strong> {mf}
                </div>
              ))}
            </div>
          )}

          {policyChain.missingDocumentNeeded && (
            <div className="alert-item amber" style={{ marginBottom: 12 }}>
              <strong>Missing Source Document:</strong> {policyChain.missingDocumentNeeded}
            </div>
          )}

          {policyChain.traversedEdges.length > 0 && (
            <>
              <h4 style={{ fontSize: 12.5, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 6 }}>
                Traversed Rule Dependency Graph ({policyChain.traversedEdges.length} edges)
              </h4>
              <div className="edge-graph">
                {policyChain.traversedEdges.map((e) => (
                  <div key={e.id} className="edge-row">
                    <span className="node-tag">{e.from}</span>
                    <span className="edge-rel">{e.relation.replace(/_/g, ' ')}</span>
                    <span className="node-tag">{e.to}</span>
                    <span className="muted">{e.label}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {policyChain.retrievedClauses.length > 0 && (
            <>
              <h4 style={{ fontSize: 12.5, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 8 }}>
                Verified FSRA Citations ({policyChain.retrievedClauses.length} clauses)
              </h4>
              {policyChain.retrievedClauses.map((step) => {
                const isMissedByNaive = missedClauseIds.includes(step.clause.id);
                const isOpen = !!expandedQuotes[step.clause.id];
                return (
                  <div key={step.clause.id} className="clause-card">
                    <div className="clause-card-head">
                      <div>
                        <span className="clause-id">{step.clause.id}</span>{' '}
                        <strong style={{ fontSize: 13 }}>{step.clause.formCode}</strong>{' '}
                        <span className="muted">({step.clause.section})</span>
                      </div>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        <span className="badge badge-neutral">
                          {step.reason === 'graph_hop' ? 'Graph Hop' : 'Routed Seed'}
                        </span>
                        {isMissedByNaive && (
                          <span className="badge badge-green">Missed by Naive RAG</span>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: 12.5, marginBottom: 6 }}>{step.clause.title}</div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => toggleQuote(step.clause.id)}
                      >
                        {isOpen ? 'Hide verbatim FSRA quote' : 'Show verbatim FSRA quote'}
                      </button>
                      <a href={step.clause.sourceUrl} target="_blank" rel="noreferrer">
                        FSRA page ↗
                      </a>
                      {step.clause.pdfUrl && (
                        <a href={step.clause.pdfUrl} target="_blank" rel="noreferrer">
                          Official PDF ↗
                        </a>
                      )}
                    </div>
                    {isOpen && (
                      <blockquote className="clause-quote">&ldquo;{step.clause.verbatimQuote}&rdquo;</blockquote>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
