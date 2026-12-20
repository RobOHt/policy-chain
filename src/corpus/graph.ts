import { CLAUSE_BY_ID, CLAUSES } from './clauses';
import type { ClauseNode, CoverageFamily, PolicyEdge } from './types';

export const POLICY_EDGES: PolicyEdge[] = [
  // DCPD & OPCF 49 & Lienholder / Depreciation interactions
  {
    id: 'E-OPCF49-OVERRIDES-DCPD',
    from: 'OPCF49-1',
    to: 'OAP1-6.1',
    relation: 'overrides',
    label: 'OPCF 49 waives DCPD & bars Collision/All Perils',
    condition: 'When insured has signed OPCF 49 (DCPD opt-out)',
  },
  {
    id: 'E-OPCF49-DETAILS',
    from: 'OPCF49-1',
    to: 'OPCF49-2',
    relation: 'depends_on',
    label: 'Check s. 2.2 carveout, lender warning & reinstatement',
    condition: 'Always check alongside OPCF 49 warning',
  },
  {
    id: 'E-OPCF49-LIENHOLDER',
    from: 'OPCF49-2',
    to: 'OPCF23A-1',
    relation: 'interacts_with',
    label: 'OPCF 23A joint Section 6 payment voided if OPCF 49 signed',
    condition: 'When vehicle is financed or leased',
  },
  {
    id: 'E-OPCF49-OPCF43',
    from: 'OPCF43-1',
    to: 'OPCF49-1',
    relation: 'restricts',
    label: 'OPCF 43 DCPD top-up unavailable if OPCF 49 signed',
    condition: 'When evaluating depreciation waiver on a DCPD loss',
  },

  // July 1, 2026 SABS transition & OPCF 47R
  {
    id: 'E-SABS-2026-SUPERSEDES',
    from: 'OAP1-4.1.1',
    to: 'SABS-PRE-2026',
    relation: 'supersedes_by_date',
    label: 'July 1, 2026 reform makes non-medical SABS optional',
    condition: 'Policy effective or incident date on or after 2026-07-01',
  },
  {
    id: 'E-SABS-WHO-COVERED',
    from: 'OAP1-4.1.1',
    to: 'OAP1-4.1.2',
    relation: 'restricts',
    label: 'Optional SABS restricted to named insured, spouse, dependants & listed drivers',
    condition: 'Always check post-July 1, 2026 optional benefit eligibility',
  },
  {
    id: 'E-SABS-OPCF47R',
    from: 'OAP1-4.1.2',
    to: 'OPCF47R-2',
    relation: 'requires_written_consent',
    label: 'Renewal rollover requires written declination; waives s. 268 priority',
    condition: 'For renewing policies or optional SABS claims on/after 2026-07-01',
  },

  // Excluded Driver & Rental Car cross-endorsement trap
  {
    id: 'E-OPCF28A-OVERRIDES-BASE',
    from: 'OPCF28A-1',
    to: 'OAP1-1.8.2',
    relation: 'overrides',
    label: 'OPCF 28A strips all coverage (incl. temp substitute & newly acquired) and requires dual signatures',
    condition: 'When an Excluded Driver is named on the policy',
  },
  {
    id: 'E-OPCF27-EXCLUDED-BAR',
    from: 'OPCF27-4',
    to: 'OPCF28A-1',
    relation: 'restricts',
    label: 'OPCF 27 explicitly denies rental-car Liability for Excluded Drivers',
    condition: 'When an Excluded Driver operates a rented or leased car',
  },
  {
    id: 'E-OPCF27-PAIR',
    from: 'OPCF27-3',
    to: 'OPCF27-4',
    relation: 'depends_on',
    label: 'Combine 4,500 kg GVWR/household caps with 30-day & excluded-driver limits',
    condition: 'Always evaluate full OPCF 27 constraints together',
  },
  {
    id: 'E-OPCF27-TERRITORY',
    from: 'OPCF27-3',
    to: 'OAP1-1.2',
    relation: 'depends_on',
    label: 'OPCF 27 follows OAP 1 Canada/US territorial limit',
    condition: 'When renting outside Canada (US vs Mexico/Europe)',
  },

  // Loss of Use (s. 7.4.4) <-> OPCF 20
  {
    id: 'E-OPCF20-OVERRIDES-744',
    from: 'OPCF20-1',
    to: 'OAP1-7.4.4',
    relation: 'overrides',
    label: 'OPCF 20 replaces s. 7.4.4 theft-only 72-hr/$900 cap for all insured perils',
    condition: 'When OPCF 20 Transportation Replacement is attached',
  },

  // Depreciation (s. 7.7) <-> OPCF 43 & Electronics <-> OPCF 38
  {
    id: 'E-OPCF43-OVERRIDES-77',
    from: 'OPCF43-1',
    to: 'OAP1-7.7',
    relation: 'overrides',
    label: 'OPCF 43 waives ACV depreciation for new-car original purchaser (excl. tires/batteries)',
    condition: 'When OPCF 43 is attached to a new vehicle',
  },
  {
    id: 'E-OPCF38-EXTENDS-77',
    from: 'OPCF38-1',
    to: 'OAP1-7.7',
    relation: 'extends',
    label: 'OPCF 38 schedules aftermarket electronics above $1,500 base cap',
    condition: 'When aftermarket electronics exceed $1,500 ACV',
  },

  // Uninsured Auto (s. 5.2.3) <-> OPCF 44R
  {
    id: 'E-OPCF44R-EXTENDS-5',
    from: 'OPCF44R-1',
    to: 'OAP1-5.2.3',
    relation: 'extends',
    label: 'OPCF 44R tops up bodily injury against underinsured/uninsured drivers (not hit-and-run property)',
    condition: 'When evaluating uninsured, underinsured, or hit-and-run claims',
  },

  // Suspension (OPCF 16) <-> Reinstatement (OPCF 17)
  {
    id: 'E-OPCF16-REQUIRES-17',
    from: 'OPCF16-1',
    to: 'OPCF17-1',
    relation: 'depends_on',
    label: 'Coverage stays suspended until OPCF 17 is issued (no retroactive gap coverage)',
    condition: 'When suspending or returning a stored vehicle to road use',
  },

  // Tort Deductible 2026 vs 2027 <-> OPCF 48
  {
    id: 'E-IDX-2027-SUPERSEDES-2026',
    from: 'FSRA-IDX-2027',
    to: 'FSRA-IDX-2026',
    relation: 'supersedes_by_date',
    label: '2027 indexation (3.1%) supersedes 2026 (2.4%) starting Jan 1, 2027',
    condition: 'When checking tort deductible or threshold across 2026 vs 2027',
  },
  {
    id: 'E-OPCF48-OFFSETS-IDX26',
    from: 'OPCF48-1',
    to: 'FSRA-IDX-2026',
    relation: 'extends',
    label: 'OPCF 48 offsets the 2026 $47,913.01 statutory tort deductible',
    condition: 'For 2026 tort awards subject to s. 267.5(7)',
  },
  {
    id: 'E-OPCF48-OFFSETS-IDX27',
    from: 'OPCF48-1',
    to: 'FSRA-IDX-2027',
    relation: 'extends',
    label: 'OPCF 48 offsets the 2027 $49,398.31 statutory tort deductible',
    condition: 'For 2027 tort awards subject to s. 267.5(7)',
  },

  // Rideshare / Carshare / Delivery <-> Paying Passengers Exclusion & Material Change
  {
    id: 'E-RIDE-EXTENDS-181',
    from: 'FSRA-RIDE-1',
    to: 'OAP1-1.8.1',
    relation: 'interacts_with',
    label: 'FSRA-approved platform policies cover app-on period; unlisted apps remain excluded under s. 1.8.1',
    condition: 'When driver uses vehicle for ridesharing, carsharing, or delivery',
  },
  {
    id: 'E-RIDE-MATERIAL-CHANGE',
    from: 'FSRA-RIDE-1',
    to: 'OAP1-1.4.4',
    relation: 'requires_written_consent',
    label: 'Commercial/rideshare/delivery use is a material change requiring disclosure within 14 days',
    condition: 'When driver starts commercial app driving on a personal policy',
  },

  // Newly Acquired / Temp Substitute <-> Excluded Driver
  {
    id: 'E-NEWACQ-SUB',
    from: 'OAP1-2.2.1',
    to: 'OAP1-2.2.2',
    relation: 'interacts_with',
    label: 'Distinguish newly acquired (14-day rule) vs temporary substitute (out-of-service & non-household)',
    condition: 'When evaluating coverage on another vehicle',
  },
  {
    id: 'E-SUB-EXCLUDED',
    from: 'OAP1-2.2.2',
    to: 'OPCF28A-1',
    relation: 'restricts',
    label: 'Excluded Driver bar applies to temporary substitute and newly acquired vehicles too',
    condition: 'When an excluded driver operates a replacement or loaner car',
  },
];

export function isClauseActiveOnDate(clause: ClauseNode, isoDate: string): boolean {
  if (clause.effectiveFrom && isoDate < clause.effectiveFrom) return false;
  if (clause.effectiveUntil && isoDate > clause.effectiveUntil) return false;
  return true;
}

export function getNeighborEdges(clauseId: string): PolicyEdge[] {
  return POLICY_EDGES.filter((e) => e.from === clauseId || e.to === clauseId);
}

export function getClausesByFamily(family: CoverageFamily): ClauseNode[] {
  return CLAUSES.filter((c) => c.coverageFamily === family);
}

export function validateGraphIntegrity(): string[] {
  const errors: string[] = [];
  for (const edge of POLICY_EDGES) {
    if (!CLAUSE_BY_ID[edge.from]) {
      errors.push(`Edge ${edge.id} references unknown source clause ${edge.from}`);
    }
    if (!CLAUSE_BY_ID[edge.to]) {
      errors.push(`Edge ${edge.id} references unknown target clause ${edge.to}`);
    }
  }
  return errors;
}
