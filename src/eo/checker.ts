import { CLAUSE_BY_ID } from '../corpus/clauses';
import type { BindSchedule, EoAuditResult, EoFinding } from './types';

function findEvidenceLine(transcript: string, regex: RegExp): string {
  const lines = transcript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    if (regex.test(line)) return line;
  }
  const match = transcript.match(regex);
  return match ? match[0] : 'Detected in client transcript';
}

export function runBindEoAudit(transcript: string, schedule: BindSchedule): EoAuditResult {
  const findings: EoFinding[] = [];
  let checkedRuleCount = 0;

  // Rule 1: OPCF 49 DCPD opt-out on financed/leased vehicle or missing signed form or promised not-at-fault coverage
  checkedRuleCount++;
  const mentionsDcpdOptOut =
    schedule.hasOpcf49OptOut ||
    /\b(opcf\s*49|drop\s+dcpd|opt\s+out\s+of\s+dcpd|cheapest\s+possible|remove\s+dcpd)\b/i.test(
      transcript,
    );
  const mentionsFinanced =
    schedule.isFinancedOrLeased ||
    /\b(financ(ed|ing)|car\s+loan|leas(e|ed|ing)|bank\s+loan|lienholder|monthly\s+payments\s+to\s+(the\s+)?(dealer|bank|honda|toyota|rbc|td|scotiabank))\b/i.test(
      transcript,
    );

  if (schedule.hasOpcf49OptOut && mentionsFinanced) {
    findings.push({
      id: 'EO-OPCF49-FINANCED',
      severity: 'CRITICAL',
      title: 'OPCF 49 DCPD opt-out attached to a financed/leased vehicle',
      transcriptEvidence: findEvidenceLine(
        transcript,
        /financ|loan|leas|lienholder|opcf\s*49|dcpd|cheapest/i,
      ),
      bindMismatch:
        'Bind schedule attaches OPCF 49 (waiving DCPD and barring Collision/All Perils) on a financed/leased vehicle. OPCF 49 warns not to sign without lender consent, and OPCF 23A joint Section 6 protection is voided.',
      requiredAction:
        'Remove OPCF 49 (or obtain written lender consent) and confirm Section 6 DCPD + Collision/All Perils + OPCF 23A satisfy the finance/lease agreement before bind.',
      governingClauses: [CLAUSE_BY_ID['OPCF49-1'], CLAUSE_BY_ID['OPCF49-2'], CLAUSE_BY_ID['OPCF23A-1']],
    });
  }
  if (schedule.hasOpcf49OptOut && !schedule.hasOpcf49SignedForm) {
    findings.push({
      id: 'EO-OPCF49-UNSIGNED',
      severity: 'CRITICAL',
      title: 'OPCF 49 scheduled without signed written confirmation',
      transcriptEvidence: findEvidenceLine(transcript, /opcf\s*49|dcpd|opt\s+out|cheapest/i),
      bindMismatch:
        'OAP 1 Section 6.1 and OPCF 49 require explicit written confirmation from the insured acknowledging zero recovery even at 0% fault (including from the at-fault party\'s insurer).',
      requiredAction:
        'Explain that OPCF 49 bars recovery even at 0% fault and collect signed OPCF 49 before binding.',
      governingClauses: [CLAUSE_BY_ID['OAP1-6.1'], CLAUSE_BY_ID['OPCF49-1']],
    });
  }
  if (schedule.hasOpcf49OptOut && schedule.hasCollisionOrAllPerils) {
    findings.push({
      id: 'EO-OPCF49-COLLISION-CONFLICT',
      severity: 'CRITICAL',
      title: 'Illegal bind combination: OPCF 49 cannot coexist with Collision or All Perils',
      transcriptEvidence: findEvidenceLine(transcript, /collision|all\s+perils|opcf\s*49|dcpd/i),
      bindMismatch:
        'OAP 1 Section 6.1 prohibits insurers from offering or issuing Collision/Upset or All Perils once the insured elects out of DCPD via OPCF 49.',
      requiredAction:
        'Either remove OPCF 49 to keep Collision/DCPD, or strip Collision/All Perils if the insured genuinely signs OPCF 49.',
      governingClauses: [CLAUSE_BY_ID['OAP1-6.1'], CLAUSE_BY_ID['OPCF49-1']],
    });
  }
  if (
    mentionsDcpdOptOut &&
    /\b(other\s+guy'?s?\s+insurance|at[- ]fault\s+driver'?s?\s+insurer|not\s+my\s+fault.*pay)\b/i.test(
      transcript,
    )
  ) {
    findings.push({
      id: 'EO-OPCF49-MISCONCEPTION',
      severity: 'CRITICAL',
      title: 'Client believes the at-fault driver\'s insurer will still pay after OPCF 49',
      transcriptEvidence: findEvidenceLine(
        transcript,
        /other\s+guy|at[- ]fault|not\s+my\s+fault/i,
      ),
      bindMismatch:
        'Transcript shows the client expects to claim from an at-fault driver\'s insurer, which is legally barred by Insurance Act s. 263 and OPCF 49.',
      requiredAction:
        'Correct this misconception on the record in writing before accepting OPCF 49.',
      governingClauses: [CLAUSE_BY_ID['OPCF49-1'], CLAUSE_BY_ID['OAP1-6.1']],
    });
  }

  // Rule 2: Post-July 1, 2026 SABS Optionality & Written Declination (OPCF 47R)
  checkedRuleCount++;
  const postJuly2026 = schedule.policyEffectiveDate >= '2026-07-01';
  if (postJuly2026 && !schedule.hasOptionalSabsIncomeReplacement) {
    const clientExpectsIncomeProtection =
      /\b(self[- ]?employed|sole\s+earner|no\s+work(place)?\s+benefits|no\s+disability|can'?t\s+afford\s+to\s+miss\s+work|income\s+replacement|paycheck|paycheque|lost\s+wages)\b/i.test(
        transcript,
      );
    if (schedule.isRenewal && !schedule.hasWrittenSabsDeclination) {
      findings.push({
        id: 'EO-SABS-2026-RENEWAL-UNSIGNED',
        severity: 'CRITICAL',
        title: 'Post-July 1, 2026 renewal removes Income Replacement without written declination (OPCF 47R)',
        transcriptEvidence: findEvidenceLine(
          transcript,
          /renew|income|benefits|cheaper|strip|drop|cut/i,
        ),
        bindMismatch:
          'Under OPCF 47R s. 3, existing Ontario policies renewing on/after July 1, 2026 automatically retain pre-July 2026 SABS benefits unless the insured agrees IN WRITING to decline them.',
        requiredAction:
          'Either keep pre-July 2026 optional SABS on the renewal or obtain signed OPCF 47R written declination before bind.',
        governingClauses: [CLAUSE_BY_ID['OPCF47R-2'], CLAUSE_BY_ID['OAP1-4.1.1']],
      });
    } else if (clientExpectsIncomeProtection) {
      findings.push({
        id: 'EO-SABS-2026-INCOME-GAP',
        severity: 'HIGH',
        title: 'Self-employed / no-workplace-benefits client bound post-July 1, 2026 WITHOUT Income Replacement',
        transcriptEvidence: findEvidenceLine(
          transcript,
          /self[- ]?employed|sole\s+earner|no\s+work|no\s+disability|miss\s+work|income|payche/i,
        ),
        bindMismatch:
          'Effective July 1, 2026, OAP 1 s. 4.1.1 only mandates Medical, Rehabilitation, and Attendant Care. Income Replacement is no longer automatic, yet the bind schedule omits optional SABS.',
        requiredAction:
          'Quote optional Income Replacement (and Caregiver/Non-Earner as applicable) via OPCF 47R and log signed written election or declination.',
        governingClauses: [CLAUSE_BY_ID['OAP1-4.1.1'], CLAUSE_BY_ID['OPCF47R-2']],
      });
    }
  }

  // Rule 3: Excluded Driver (OPCF 28A) dual signature + rental car / occasional driving exposure
  checkedRuleCount++;
  const mentionsExcludedOrTeen =
    schedule.hasOpcf28aExcludedDriver ||
    /\b(excluded\s+driver|opcf\s*28a|exclude\s+(my|our)\s+(son|daughter|teen|brother|spouse|roommate)|g2\s+driver\s+in\s+the\s+house)\b/i.test(
      transcript,
    );
  if (schedule.hasOpcf28aExcludedDriver && !schedule.hasOpcf28aBothSignatures) {
    findings.push({
      id: 'EO-OPCF28A-SIGNATURES',
      severity: 'CRITICAL',
      title: 'OPCF 28A missing dual signatures (both Named Insured AND Excluded Driver required)',
      transcriptEvidence: findEvidenceLine(transcript, /exclud|28a|son|daughter|teen|g2/i),
      bindMismatch:
        'OPCF 28A Sections 3 and 4 require signed acknowledgements from BOTH the Named Insured(s) AND the Excluded Driver.',
      requiredAction:
        'Collect both signatures on OPCF 28A before binding and confirm both understand there is zero liability or emergency driving coverage.',
      governingClauses: [CLAUSE_BY_ID['OPCF28A-1'], CLAUSE_BY_ID['OAP1-1.8.2']],
    });
  }
  if (
    mentionsExcludedOrTeen &&
    /\b(only\s+(drive\s+)?in\s+an?\s+emergency|just\s+to\s+the\s+grocery|occasionally\s+borrows|(might|maybe)\s+(drive\s+)?(the\s+)?rental|drive\s+it\s+once\s+in\s+a\s+while)\b/i.test(
      transcript,
    )
  ) {
    findings.push({
      id: 'EO-OPCF28A-DRIVING-RISK',
      severity: 'CRITICAL',
      title: 'Client expects Excluded Driver to drive occasionally / in emergencies / in rentals',
      transcriptEvidence: findEvidenceLine(
        transcript,
        /emergency|grocery|occasionally|rental|once\s+in\s+a\s+while/i,
      ),
      bindMismatch:
        'OPCF 28A and OPCF 27 s. 4.1 allow ZERO driving by an Excluded Driver — not in emergencies, not in temporary substitutes, and not in rental cars.',
      requiredAction:
        'Do not bind OPCF 28A if the household driver will ever operate the vehicle; rate them as an occasional/listed driver instead.',
      governingClauses: [CLAUSE_BY_ID['OPCF28A-1'], CLAUSE_BY_ID['OPCF27-4']],
    });
  }

  // Rule 4: Ridesharing / Carsharing / Unlisted Delivery Apps (DoorDash, Instacart, Skip, Uber, Turo)
  checkedRuleCount++;
  const mentionsUnlistedDelivery = /\b(doordash|instacart|skip\s*the\s*dishes|skipthedishes)\b/i.test(
    transcript,
  );
  const mentionsApprovedPlatform = /\b(uber(\s+eats)?|lyft|turo|amazon\s+flex|uride|outdoorsy)\b/i.test(
    transcript,
  );
  if (mentionsUnlistedDelivery && !schedule.hasCommercialOrRideshareEndorsement) {
    findings.push({
      id: 'EO-UNLISTED-DELIVERY',
      severity: 'CRITICAL',
      title: 'Undisclosed commercial food/grocery delivery (not on FSRA approved platform list)',
      transcriptEvidence: findEvidenceLine(transcript, /doordash|instacart|skip/i),
      bindMismatch:
        'DoorDash, Instacart, and SkipTheDishes are NOT on FSRA\'s list of approved blanket commercial policies. Binding a personal OAP 1 without commercial delivery endorsement exposes the insured to denied claims and s. 1.5 material-change misrepresentation.',
      requiredAction:
        'Disclose delivery use to the carrier and bind an explicit commercial/delivery endorsement or commercial auto policy before binding.',
      governingClauses: [
        CLAUSE_BY_ID['FSRA-RIDE-1'],
        CLAUSE_BY_ID['OAP1-1.8.1'],
        CLAUSE_BY_ID['OAP1-1.4.4'],
      ],
    });
  } else if (mentionsApprovedPlatform && !schedule.hasCommercialOrRideshareEndorsement) {
    findings.push({
      id: 'EO-RIDESHARE-DISCLOSURE',
      severity: 'HIGH',
      title: 'Rideshare/carshare use disclosed without personal-policy endorsement / carrier notice',
      transcriptEvidence: findEvidenceLine(transcript, /uber|lyft|turo|amazon\s+flex|uride/i),
      bindMismatch:
        'While FSRA-approved commercial policies cover the app-on period (e.g., Uber/Uber Eats via Definity; Lyft/Turo via Aviva), personal OAP 1 applies when the app is off and requires material-change disclosure and carrier rideshare permission.',
      requiredAction:
        'Confirm carrier accepts rideshare/carshare exposure and attach the carrier\'s rideshare/TNC endorsement before bind.',
      governingClauses: [
        CLAUSE_BY_ID['FSRA-RIDE-1'],
        CLAUSE_BY_ID['OAP1-1.8.1'],
        CLAUSE_BY_ID['OAP1-1.4.4'],
      ],
    });
  }

  // Rule 5: OPCF 27 Non-Owned / Rental Car weight (>4,500 kg U-Haul), >30 days, or Mexico/Europe travel
  checkedRuleCount++;
  const mentionsHeavyTruck = /\b(u[- ]?haul|moving\s+truck|box\s+truck|26[- ]?foot|5,?000\s*kg|6,?000\s*kg)\b/i.test(
    transcript,
  );
  const mentionsLongRental = /\b(45\s+days|60\s+days|two\s+months|2\s+months|over\s+30\s+days)\b/i.test(
    transcript,
  );
  const mentionsMexicoEurope = /\b(mexico|cancun|europe|italy|spain|france|uk|london)\b/i.test(
    transcript,
  );
  if (mentionsHeavyTruck) {
    findings.push({
      id: 'EO-OPCF27-GVWR',
      severity: 'HIGH',
      title: 'Client plans to rely on OPCF 27 for a moving truck / U-Haul (4,500 kg GVWR cap)',
      transcriptEvidence: findEvidenceLine(transcript, /u[- ]?haul|moving\s+truck|box\s+truck|26/i),
      bindMismatch:
        'OPCF 27 s. 3.2.1 applies ONLY to vehicles with a GVWR of 4,500 kg or less. Most large U-Haul / box trucks exceed 4,500 kg GVWR and are completely uncovered.',
      requiredAction:
        'Warn the client in writing to verify the truck\'s GVWR is <= 4,500 kg or buy the rental company\'s damage waiver.',
      governingClauses: [CLAUSE_BY_ID['OPCF27-3']],
    });
  }
  if (mentionsLongRental) {
    findings.push({
      id: 'EO-OPCF27-30DAY',
      severity: 'HIGH',
      title: 'Planned rental exceeds OPCF 27\'s 30-day maximum duration',
      transcriptEvidence: findEvidenceLine(transcript, /45\s+days|60\s+days|two\s+months|2\s+months|30\s+days/i),
      bindMismatch:
        'OPCF 27 s. 4.1 limits rental/lease liability coverage to periods of NOT MORE THAN 30 days.',
      requiredAction:
        'Advise the client that rentals over 30 days are outside OPCF 27 and require separate coverage.',
      governingClauses: [CLAUSE_BY_ID['OPCF27-4']],
    });
  }
  if (mentionsMexicoEurope) {
    findings.push({
      id: 'EO-TERRITORY-OUTSIDE-NA',
      severity: 'HIGH',
      title: 'Client expects Ontario auto / OPCF 27 coverage in Mexico or Europe',
      transcriptEvidence: findEvidenceLine(transcript, /mexico|cancun|europe|italy|spain|france|uk/i),
      bindMismatch:
        'OAP 1 Section 1.2 limits territory strictly to Canada and the United States (and vessels between their ports).',
      requiredAction:
        'Inform the client in writing that OAP 1 and OPCF 27 provide zero coverage outside Canada and the US.',
      governingClauses: [CLAUSE_BY_ID['OAP1-1.2'], CLAUSE_BY_ID['OPCF27-3']],
    });
  }

  // Rule 6: Brand-new car depreciation waiver (OPCF 43) & aftermarket electronics ($1,500 cap -> OPCF 38)
  checkedRuleCount++;
  const mentionsNewCar = /\b(brand[- ]?new|just\s+picked\s+up\s+from\s+the\s+dealer|2026\s+.*0\s*km|original\s+purchaser|new\s+off\s+the\s+lot)\b/i.test(
    transcript,
  );
  if (mentionsNewCar && !schedule.hasOpcf43DepreciationWaiver) {
    findings.push({
      id: 'EO-OPCF43-MISSING',
      severity: 'WARNING',
      title: 'Brand-new vehicle bound without OPCF 43 Waiver of Depreciation',
      transcriptEvidence: findEvidenceLine(transcript, /brand[- ]?new|dealer|off\s+the\s+lot|original/i),
      bindMismatch:
        'Without OPCF 43, OAP 1 s. 7.7 settles total losses at depreciated Actual Cash Value. Brokers should offer OPCF 43 on eligible brand-new vehicles and document declination if refused.',
      requiredAction:
        'Offer OPCF 43 (or OPCF 43A if leased) and record client\'s acceptance or written declination.',
      governingClauses: [CLAUSE_BY_ID['OAP1-7.7'], CLAUSE_BY_ID['OPCF43-1']],
    });
  }

  checkedRuleCount++;
  const mentionsAftermarketElectronics =
    /\b(\$([2-9],?\d{3}|\d{2},?\d{3}).*(stereo|audio|sound\s+system|speakers|electronics|dashcam|equipment)|(stereo|audio|sound\s+system|speakers|aftermarket\s+electronics).*\$([2-9],?\d{3}|\d{2},?\d{3})|custom\s+sound\s+system|aftermarket\s+stereo)\b/i.test(
      transcript,
    );
  if (mentionsAftermarketElectronics && !schedule.hasOpcf38ElectronicsScheduled) {
    findings.push({
      id: 'EO-OPCF38-CAP',
      severity: 'HIGH',
      title: 'Aftermarket electronics above $1,500 cap not scheduled on OPCF 38',
      transcriptEvidence: findEvidenceLine(
        transcript,
        /stereo|audio|sound\s+system|speakers|aftermarket|dashcam/i,
      ),
      bindMismatch:
        'OAP 1 Section 7.7 caps non-factory electronic accessories at $1,500 total ACV unless specifically scheduled on OPCF 38.',
      requiredAction:
        'Schedule the aftermarket equipment with agreed limits on OPCF 38 or document that coverage is capped at $1,500.',
      governingClauses: [CLAUSE_BY_ID['OAP1-7.7'], CLAUSE_BY_ID['OPCF38-1']],
    });
  }

  // Rule 7: Rental replacement promised after collision without OPCF 20
  checkedRuleCount++;
  if (
    /\b(rental\s+car\s+if\s+i\s+crash|loaner\s+while.*repaired|need\s+a\s+car\s+for\s+work\s+if.*accident|courtesy\s+car)\b/i.test(
      transcript,
    ) &&
    !schedule.hasOpcf20RentalReplacement
  ) {
    findings.push({
      id: 'EO-OPCF20-MISSING',
      severity: 'HIGH',
      title: 'Client expects a rental car during collision repairs, but OPCF 20 is missing',
      transcriptEvidence: findEvidenceLine(transcript, /rental|loaner|courtesy\s+car|need\s+a\s+car/i),
      bindMismatch:
        'Base OAP 1 s. 7.4.4 provides rental coverage ONLY after theft (with a 72-hour wait and $900 cap), NOT during at-fault collision repairs.',
      requiredAction:
        'Attach OPCF 20 (Transportation Replacement) with agreed daily/occurrence limits or confirm the gap in writing.',
      governingClauses: [CLAUSE_BY_ID['OAP1-7.4.4'], CLAUSE_BY_ID['OPCF20-1']],
    });
  }

  // Rule 8: OPCF 16 Suspension active without OPCF 17 reinstatement when client says they are driving again
  checkedRuleCount++;
  if (
    schedule.hasOpcf16Suspension &&
    !schedule.hasOpcf17Reinstatement &&
    /\b(taking\s+it\s+out|driving\s+it\s+(this\s+weekend|tomorrow|again|next\s+week)|pulling.*out\s+of\s+storage|spring\s+drive)\b/i.test(
      transcript,
    )
  ) {
    findings.push({
      id: 'EO-OPCF17-REQUIRED',
      severity: 'CRITICAL',
      title: 'Vehicle is still suspended under OPCF 16 — cannot be driven until OPCF 17 is issued',
      transcriptEvidence: findEvidenceLine(transcript, /taking\s+it\s+out|driving|storage|spring/i),
      bindMismatch:
        'OPCF 16 cancels road Liability, SABS, Uninsured, DCPD, and Collision until OPCF 17 is issued, and OPCF 17 never applies retroactively.',
      requiredAction:
        'Issue OPCF 17 effective BEFORE the vehicle touches the road and confirm whether the 45-consecutive-day refund minimum was met.',
      governingClauses: [CLAUSE_BY_ID['OPCF16-1'], CLAUSE_BY_ID['OPCF17-1']],
    });
  }

  // Rule 9: Take-All-Comers compliance check on broker/agent refusal statements
  checkedRuleCount++;
  if (
    /\b(won'?t\s+quote\s+without\s+home|must\s+bundle\s+home|don'?t\s+quote\s+in\s+brampton|decline.*less\s+than\s+(one|1)\s+year|stall\s+the\s+quote)\b/i.test(
      transcript,
    )
  ) {
    findings.push({
      id: 'EO-TAKE-ALL-COMERS',
      severity: 'CRITICAL',
      title: 'Potential FSRA Take-All-Comers violation in quoting/declination statement',
      transcriptEvidence: findEvidenceLine(
        transcript,
        /bundle|brampton|less\s+than|stall|won'?t\s+quote/i,
      ),
      bindMismatch:
        'FSRA\'s Take-All-Comers rule prohibits refusing or delaying auto quotes based on non-bundling with property, Ontario municipality/postal code, or <1 year Canadian history.',
      requiredAction:
        'Provide a timely quote at the lowest available rate if the consumer meets FSRA-approved underwriting rules.',
      governingClauses: [CLAUSE_BY_ID['FSRA-TAC-1']],
    });
  }

  const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
  const highCount = findings.filter((f) => f.severity === 'HIGH').length;
  const warningCount = findings.filter((f) => f.severity === 'WARNING').length;

  const overallStatus =
    criticalCount > 0
      ? 'BLOCK_BIND'
      : highCount > 0 || warningCount > 0
        ? 'REVIEW_BEFORE_BIND'
        : 'CLEAR_TO_BIND';

  return {
    overallStatus,
    criticalCount,
    highCount,
    warningCount,
    findings,
    checkedRuleCount,
  };
}
