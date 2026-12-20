import { useState } from 'react';
import { CLAUSES, SOURCE_DOCUMENTS } from '../src/corpus/clauses';
import { POLICY_EDGES } from '../src/corpus/graph';
import { CorpusExplorer } from './components/CorpusExplorer';
import { EoPreCheck } from './components/EoPreCheck';
import { EvalExplorer } from './components/EvalExplorer';
import { UnderwritingLab } from './components/UnderwritingLab';

type TabId = 'underwriting' | 'eo' | 'eval' | 'corpus';

export function App() {
  const [tab, setTab] = useState<TabId>('underwriting');

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-head">
          <div className="brand">
            <h1>
              PolicyChain
              <span className="brand-pill">Ontario Personal Lines KR + E&amp;O Lab</span>
            </h1>
            <p>
              Structured dependency-graph retrieval, missing-answer abstention, and bind-time
              E&amp;O pre-check on official FSRA Ontario auto wordings (OAP 1, OPCF endorsements,
              July 1, 2026 SABS reforms, and 2026/2027 indexation).
            </p>
          </div>

          <div className="stat-pills">
            <div className="stat-pill">
              <strong>{SOURCE_DOCUMENTS.length} FSRA Docs</strong>
              <span>{CLAUSES.length} clauses · {POLICY_EDGES.length} edges</span>
            </div>
            <div className="stat-pill">
              <strong>445 vs 1,657 tok</strong>
              <span>73% smaller context</span>
            </div>
            <div className="stat-pill">
              <strong>0% vs 100%</strong>
              <span>False-confident rate</span>
            </div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main sections">
          <button
            type="button"
            className={`nav-tab ${tab === 'underwriting' ? 'active' : ''}`}
            onClick={() => setTab('underwriting')}
          >
            1. Underwriting Lab (Naive RAG vs KR)
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'eo' ? 'active' : ''}`}
            onClick={() => setTab('eo')}
          >
            2. Bind-Time E&amp;O Pre-Check
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'eval' ? 'active' : ''}`}
            onClick={() => setTab('eval')}
          >
            3. Benchmark &amp; Eval Explorer (115 Cases)
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'corpus' ? 'active' : ''}`}
            onClick={() => setTab('corpus')}
          >
            4. Official FSRA Corpus &amp; Limits
          </button>
        </nav>
      </header>

      <main>
        {tab === 'underwriting' && <UnderwritingLab />}
        {tab === 'eo' && <EoPreCheck />}
        {tab === 'eval' && <EvalExplorer />}
        {tab === 'corpus' && <CorpusExplorer />}
      </main>

      <footer className="footer-note">
        <span>
          Independent engineering demo by Robin Zhong. Not affiliated with FSRA or General Magic.
          Not legal or licensed RIBO insurance advice.
        </span>
        <span>
          <a href="https://github.com/RobOHt/policy-chain" target="_blank" rel="noreferrer">
            github.com/RobOHt/policy-chain
          </a>
        </span>
      </footer>
    </div>
  );
}
