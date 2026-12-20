import { CLAUSES, CORPUS_FETCHED_AT, SOURCE_DOCUMENTS } from '../../src/corpus/clauses';

export function CorpusExplorer() {
  return (
    <div>
      <section className="card">
        <h2>Official FSRA Ontario Auto Sources ({SOURCE_DOCUMENTS.length} Documents)</h2>
        <p className="muted">
          Every clause in PolicyChain was extracted verbatim from official Financial Services
          Regulatory Authority of Ontario (FSRA) PDFs and regulatory pages verified live on{' '}
          <strong>{CORPUS_FETCHED_AT}</strong>.
        </p>

        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Form / Code</th>
                <th>Official Document Title</th>
                <th>Edition / Effective Window</th>
                <th>Links</th>
              </tr>
            </thead>
            <tbody>
              {SOURCE_DOCUMENTS.map((doc) => (
                <tr key={doc.docId}>
                  <td>
                    <strong>{doc.formCode}</strong>
                  </td>
                  <td>{doc.title}</td>
                  <td className="muted">{doc.edition}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <a href={doc.sourceUrl} target="_blank" rel="noreferrer">
                      FSRA Page ↗
                    </a>
                    {doc.pdfUrl && (
                      <>
                        {' · '}
                        <a href={doc.pdfUrl} target="_blank" rel="noreferrer">
                          PDF ↗
                        </a>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>Read-Only MCP Server (4 Tools)</h3>
        <p className="muted">
          Any agent can invoke the exact same deterministic router, dependency-graph retriever,
          bind-time E&amp;O auditor, and clause lookup over stdio MCP:
        </p>
        <pre
          style={{
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: 12,
            overflowX: 'auto',
            fontSize: 12.5,
          }}
        >
{`git clone https://github.com/RobOHt/policy-chain && cd policy-chain && npm install
npm run mcp   # Exposes route_insurance_question, resolve_coverage_chain, check_bind_eo_gaps, lookup_clause`}
        </pre>
      </section>

      <section className="card">
        <h3>Honest Scope &amp; Limits</h3>
        <ul className="conclusions">
          <li>
            <strong>Public Ontario Auto only ({CLAUSES.length} indexed statutory clauses):</strong>{' '}
            This demo covers public FSRA Ontario personal auto wordings (OAP 1, 12 OPCFs, July 1,
            2026 SABS optionality, ridesharing/carsharing registry, Take-All-Comers, and 2026/2027
            indexation). Carrier-specific private underwriting manuals, homeowners/property wordings
            (e.g., flood-zone maps &amp; overland water), commercial lines, and non-Ontario
            provinces are intentionally outside scope and trigger abstention.
          </li>
          <li>
            <strong>Deterministic routing and synthesis:</strong> The router, dependency-graph
            traversal, abstention gate, and E&amp;O auditor run deterministically in TypeScript with
            no external LLM call so reviewers can run the lab instantly in the browser and verify
            every clause and benchmark score reproducibly. In production, a fast classifier (such as
            JEV or a fine-tuned router) sits in front of the same typed dependency graph and feeds
            the pruned clause chain to an LLM answer generator.
          </li>
          <li>
            <strong>Not licensed RIBO advice:</strong> PolicyChain is an independent engineering
            prototype demonstrating retrieval architecture, abstention gating, and regression
            evaluation. Licensed Ontario brokers must verify coverage against the insured&apos;s
            actual Certificate of Automobile Insurance and carrier manuals.
          </li>
        </ul>
      </section>
    </div>
  );
}
