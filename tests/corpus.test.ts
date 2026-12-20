import { describe, expect, it } from 'vitest';
import { CLAUSE_BY_ID, CLAUSES, SOURCE_DOCUMENTS } from '../src/corpus/clauses';
import { isClauseActiveOnDate, POLICY_EDGES, validateGraphIntegrity } from '../src/corpus/graph';

describe('FSRA Ontario Auto Corpus & Graph Integrity', () => {
  it('has zero dangling edge references', () => {
    expect(validateGraphIntegrity()).toEqual([]);
  });

  it('indexes at least 20 verified FSRA clauses across 15+ official documents', () => {
    expect(CLAUSES.length).toBeGreaterThanOrEqual(20);
    expect(SOURCE_DOCUMENTS.length).toBeGreaterThanOrEqual(15);
    expect(POLICY_EDGES.length).toBeGreaterThanOrEqual(18);
  });

  it('every clause cites an official fsrao.ca URL and non-empty verbatim quote', () => {
    for (const c of CLAUSES) {
      expect(c.sourceUrl).toMatch(/^https:\/\/www\.fsrao\.ca\//);
      expect(c.verbatimQuote.length).toBeGreaterThan(40);
      expect(c.keyFacts.length).toBeGreaterThan(0);
    }
  });

  it('enforces exact July 1, 2026 and Jan 1, 2027 effective-date windows', () => {
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['SABS-PRE-2026'], '2026-06-30')).toBe(true);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['SABS-PRE-2026'], '2026-07-01')).toBe(false);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['OAP1-4.1.1'], '2026-06-30')).toBe(false);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['OAP1-4.1.1'], '2026-07-01')).toBe(true);

    expect(isClauseActiveOnDate(CLAUSE_BY_ID['FSRA-IDX-2026'], '2026-12-31')).toBe(true);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['FSRA-IDX-2026'], '2027-01-01')).toBe(false);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['FSRA-IDX-2027'], '2026-12-31')).toBe(false);
    expect(isClauseActiveOnDate(CLAUSE_BY_ID['FSRA-IDX-2027'], '2027-01-01')).toBe(true);
  });
});
