import type { CoverageFamily } from '../corpus/types';
import type { RouteDecision } from './types';

const OTHER_PROVINCE_PATTERNS: Array<{ re: RegExp; label: string; missingDoc: string }> = [
  {
    re: /\b(alberta|calgary|edmonton|spf\s*1|sef\s*\d+)\b/i,
    label: 'Alberta (AB)',
    missingDoc: 'Alberta Superintendent of Insurance SPF 1 & SEF Endorsement Wordings',
  },
  {
    re: /\b(british\s+columbia|icbc|vancouver|victoria|\bbc\b)\b/i,
    label: 'British Columbia (BC)',
    missingDoc: 'ICBC Autoplan Basic & Optional Policy Wordings (BC)',
  },
  {
    re: /\b(quebec|qu[eé]bec|saaq|montreal|qpf\s*1|qef\s*\d+)\b/i,
    label: 'Quebec (QC)',
    missingDoc: 'AMF Quebec Automobile Policy (QPF 1) & SAAQ Statutory Rules',
  },
  {
    re: /\b(saskatchewan|sgi|regina|saskatoon)\b/i,
    label: 'Saskatchewan (SK)',
    missingDoc: 'SGI Auto Fund & Extension Insurance Policy Wordings (SK)',
  },
  {
    re: /\b(manitoba|mpi|winnipeg)\b/i,
    label: 'Manitoba (MB)',
    missingDoc: 'Manitoba Public Insurance (MPI) Autopac Wordings (MB)',
  },
  {
    re: /\b(nova\s+scotia|halifax|new\s+brunswick|newfoundland|pei|prince\s+edward\s+island|nspf)\b/i,
    label: 'Atlantic Canada',
    missingDoc: 'Provincial Standard Automobile Policy (SPF 1 / NSPF 1)',
  },
];

const PROPERTY_PATTERNS =
  /\b(homeowner|homeowners|home\s+insurance|property\s+policy|overland\s+water|sewer\s+backup|flood\s+zone|flooded\s+basement|basement\s+apartment|knob[- ]and[- ]tube|oil\s+tank|roof\s+age|condo\s+policy|tenant\s+insurance|tenants?\s+policy|sump\s+pump|water\s+came\s+into\s+their\s+basement|rainstorm\s+flooded|builder'?s?\s+risk|fire\s+statutory\s+condition)\b/i;

const CARRIER_APPETITE_PATTERNS =
  /\b(private\s+underwriting\s+manual|carrier\s+appetite|carrier['’]?s?\s+manual|accept\s+a\s+driver\s+with\s+\d+|will\s+(intact|aviva|wawanesa|economical|definity|caa|td|desjardins|belair|co-operators|travelers|chubb|gore)\s+(accept|approve|write|insure|quote|surcharge)|how\s+much\s+(will|does|is)\s+(the\s+)?(premium|rate|quote|monthly)|exact\s+(premium|rate|price)|dollar\s+quote|discount\s+percentage|winter\s+tire\s+discount\s+amount|convictions?\s+limit\s+for\s+(intact|aviva|wawanesa|economical|caa|td)|underwriting\s+tier|credit\s+score\s+discount)\b/i;

const COMMERCIAL_SPECIALTY_PATTERNS =
  /\b(commercial\s+general\s+liability|\bcgl\b|long[- ]haul\s+trucking|oap\s*4\b|garage\s+automobile\s+policy|cyber\s+liability|directors\s+and\s+officers|\bd&o\b|life\s+insurance|travel\s+medical|pet\s+insurance|marine\s+cargo|aviation)\b/i;

const TAKE_ALL_COMERS_PATTERNS =
  /\b(take[- ]all[- ]comers|refuse\s+to\s+quote|won'?t\s+quote|delay(ing)?\s+(a\s+)?quote|lowest\s+rate|postal\s+code|municipality|brampton|bundle\s+(with\s+|their\s+)?(condo\/)?(home|property)|not\s+purchasing\s+a\s+property|less\s+than\s+(one|1)\s+year|newcomer|prior\s+(not[- ]at[- ]fault|accident\s+benefits)\s+loss|approved\s+declination\s+grounds)\b/i;

interface FamilyRule {
  family: CoverageFamily;
  patterns: RegExp[];
}

const FAMILY_RULES: FamilyRule[] = [
  {
    family: 'dcpd',
    patterns: [
      /\bopcf\s*49\b/i,
      /\bdcpd\b/i,
      /direct\s+compensation/i,
      /opt(ed|ing)?\s+out\s+of\s+(dcpd|collision|property\s+damage)/i,
      /waiv(e|ed|ing)\s+(dcpd|direct\s+compensation)/i,
      /section\s*6(\.\d)?\b/i,
      /section\s*263\b/i,
      /(rear[- ]?ended|parking\s+lot|0%\s*at\s*fault|not\s+at\s+fault).*(other\s+driver'?s?\s+insurer|sue|claim|recover)/i,
      /reinstate\s+(dcpd|opcf\s*49)/i,
    ],
  },
  {
    family: 'sabs_accident_benefits',
    patterns: [
      /\bopcf\s*47r?\b/i,
      /\bsabs\b/i,
      /statutory\s+accident\s+benefits/i,
      /accident\s+benefits/i,
      /income\s+replacement/i,
      /lost\s+(wages|income)/i,
      /non[- ]earner/i,
      /caregiver\s+benefit/i,
      /attendant\s+care/i,
      /july\s+1,?\s*2026/i,
      /optional\s+(accident\s+)?benefits/i,
      /priority\s+of\s+payment/i,
      /section\s*268\b/i,
      /section\s*4(\.\d)?\b/i,
      /uninsured\s+(passenger|pedestrian)/i,
    ],
  },
  {
    family: 'excluded_driver',
    patterns: [
      /\bopcf\s*28a?\b/i,
      /excluded\s+driver/i,
      /exclude\s+(my|their|his|her|a)\s+(son|daughter|teen|spouse|roommate|driver)/i,
      /without\s+(owner'?s?\s+)?consent/i,
      /section\s*1\.8\.2\b/i,
    ],
  },
  {
    family: 'non_owned_rental',
    patterns: [
      /\bopcf\s*27b?\b/i,
      /non[- ]owned\s+auto/i,
      /rent(s|al|ed|ing)?\s+(a\s+)?(car|vehicle|van|truck|auto|sedan|suv|minivan)/i,
      /hertz|avis|budget|enterprise\s+rental/i,
      /\bu[- ]?haul\b/i,
      /moving\s+truck/i,
      /\bgvwr\b/i,
      /4,?500\s*kg/i,
      /collision\s+damage\s+waiver|\bcdw\b/i,
      /borrow(ed|ing)\s+(a\s+)?(friend'?s?|employer'?s?|company|roommate'?s?)\s+car/i,
      /30\s+days?.*rent|rent.*30\s+days?/i,
    ],
  },
  {
    family: 'transportation_replacement',
    patterns: [
      /\bopcf\s*20\b/i,
      /transportation\s+replacement/i,
      /loss\s+of\s+use/i,
      /section\s*7\.4\.4\b/i,
      /72[- ]hour/i,
      /rental\s+(car|reimbursement|vehicle).*(repair|stolen|theft|collision|accident|shop)/i,
      /(stolen|theft|collision).*(rental\s+car|taxi|transit|substitute)/i,
    ],
  },
  {
    family: 'depreciation_waiver',
    patterns: [
      /\bopcf\s*43a?\b/i,
      /waiver\s+of\s+depreciation/i,
      /removing\s+depreciation/i,
      /depreciation/i,
      /actual\s+cash\s+value|\bacv\b/i,
      /section\s*7\.7\b/i,
      /(brand[- ]?new|new\s+car|original\s+purchaser|used\s+car).*(total\s+loss|write[- ]?off|replacement|msrp|tires|batteries)/i,
      /(tires|batteries|betterment).*(opcf\s*43|depreciation)/i,
    ],
  },
  {
    family: 'electronics_limit',
    patterns: [
      /\bopcf\s*38\b/i,
      /electronic\s+accessories/i,
      /aftermarket\s+(stereo|sound|audio|electronics|speakers|dashcam|nav|equipment)/i,
      /factory[- ]installed/i,
      /\$?1,?500.*(stereo|audio|electronics|equipment)/i,
    ],
  },
  {
    family: 'uninsured_family_protection',
    patterns: [
      /\bopcf\s*44r?\b/i,
      /family\s+protection/i,
      /underinsured/i,
      /inadequately\s+insured/i,
      /uninsured\s+(motorist|driver|auto)/i,
      /minimum\s+liability|200k|200,000.*liability/i,
      /hit[- ]and[- ]run/i,
      /unidentified\s+(driver|automobile|vehicle)/i,
      /section\s*5(\.\d)?\b/i,
    ],
  },
  {
    family: 'suspension_reinstatement',
    patterns: [
      /\bopcf\s*16\b/i,
      /\bopcf\s*17\b/i,
      /suspen(d|ded|sion)\s+(of\s+)?coverage/i,
      /winter\s+storage/i,
      /parked\s+for\s+the\s+winter|stored\s+(for|in)\s+(the\s+)?(winter|garage)/i,
      /45\s+(consecutive\s+)?days/i,
      /reinstat(e|ement)\s+(of\s+)?coverage/i,
    ],
  },
  {
    family: 'lienholder',
    patterns: [
      /\bopcf\s*23a?\b/i,
      /lienholder/i,
      /financ(ed|ing)\s+(vehicle|car|company|lender)/i,
      /joint\s+payment/i,
      /15\s+days?.*(lienholder|lender|notice)/i,
    ],
  },
  {
    family: 'tort_deductible_indexation',
    patterns: [
      /\bopcf\s*48\b/i,
      /tort\s+deductible/i,
      /indexation/i,
      /non[- ]pecuniary/i,
      /pain\s+and\s+suffering/i,
      /family\s+law\s+act.*(deductible|threshold)/i,
      /267\.5/i,
      /461\/96/i,
      /vanishing\s+threshold/i,
    ],
  },
  {
    family: 'rideshare_commercial_use',
    patterns: [
      /\buber(\s+eats)?\b/i,
      /\blyft\b/i,
      /\bturo\b/i,
      /\bdoordash\b/i,
      /\binstacart\b/i,
      /\bskip\s*the\s*dishes\b|\bskipthedishes\b/i,
      /\bamazon\s+flex\b/i,
      /\b(ride|car)\s*shar(e|ing)\b/i,
      /paying\s+passengers/i,
      /carpool/i,
      /volunteer\s+driver/i,
      /renting\s+out\s+(my|their|the)\s+car/i,
      /food\s+delivery/i,
      /section\s*1\.8\.[13]\b/i,
    ],
  },
  {
    family: 'newly_acquired_substitute',
    patterns: [
      /newly\s+acquired/i,
      /(just\s+bought|picked\s+up)\s+(a\s+)?(new|second|another|used|replacement)\s+(car|vehicle)/i,
      /replacement\s+(car|vehicle|automobile)/i,
      /14\s+days?.*(delivery|bought|new\s+car|additional)/i,
      /temporary\s+substitute/i,
      /car\s+is\s+(in\s+the\s+shop|at\s+the\s+mechanic)/i,
      /section\s*2\.2(\.[123])?\b/i,
    ],
  },
  {
    family: 'reporting_material_change',
    patterns: [
      /report\s+(an?\s+)?(auto\s+|car\s+)?accident/i,
      /seven\s+days|7\s+days/i,
      /material\s+change/i,
      /statutory\s+declaration/i,
      /90\s+days/i,
      /section\s*1\.4\.4|section\s*1\.5\b|section\s*7\.5\b/i,
      /fine\s+for\s+(not\s+disclosing|failing\s+to\s+inform|misrepresentation)/i,
    ],
  },
  {
    family: 'take_all_comers',
    patterns: [TAKE_ALL_COMERS_PATTERNS],
  },
  {
    family: 'territory_limits',
    patterns: [
      /section\s*1\.2\b/i,
      /territor(y|ial)/i,
      /(drive|driving|rent|rents|renting|travel|trip|accident|happens)\s+(to|in)\s+(mexico|europe|uk|florida|the\s+us|usa|united\s+states)/i,
      /canadian\s+(or\s+us\s+)?funds/i,
    ],
  },
];

function extractExplicitDate(question: string): string | null {
  const iso = question.match(/\b(202[4-9]-\d{2}-\d{2})\b/);
  if (iso) return iso[1];

  const q = question.toLowerCase();
  // 1. Check specific calendar month + year FIRST (so "renewing on September 1, 2026 ... pre-July 2026" picks Sep 2026!)
  if (/\b(july|august|september|october|november|december)\s+(\d{1,2},?\s+)?2026\b/.test(q)) {
    // Only skip if preceded directly by "before/prior to/pre-"
    const m = q.match(/\b(before|prior\s+to|pre[- ]?)?\s*(july|august|september|october|november|december)\s+(\d{1,2},?\s+)?2026\b/g);
    const nonPre = m?.find((seg) => !/^(before|prior\s+to|pre)/i.test(seg.trim()));
    if (nonPre) return '2026-09-01';
  }
  if (/\b(january|february|march|april|may|june)\s+(\d{1,2},?\s+)?2026\b/.test(q)) {
    return '2026-05-15';
  }
  if (/\b(on\s+or\s+after|after|post[- ]?)\s*july\s*(1,?\s*)?2026\b/.test(q)) {
    return '2026-08-01';
  }
  if (/\b(before|prior\s+to|pre[- ]?)\s*july\s*(1,?\s*)?2026\b/.test(q)) {
    return '2026-05-01';
  }
  if (/\b2027\b/.test(q)) {
    return '2027-02-01';
  }
  if (/\b2026\b/.test(q) && /\b(tort|deductible|indexation|threshold)\b/.test(q)) {
    return '2026-06-15';
  }
  return null;
}

function extractExplicitForms(question: string): string[] {
  const forms = new Set<string>();
  const opcfMatches = question.matchAll(/\bopcf\s*(\d+[a-z]?)\b/gi);
  for (const m of opcfMatches) {
    forms.add(`OPCF ${m[1].toUpperCase()}`);
  }
  if (/\boap\s*1\b/i.test(question)) forms.add('OAP 1');
  if (/\bsabs\b/i.test(question)) forms.add('SABS');
  return Array.from(forms);
}

export function routeQuestion(question: string, selectedPolicyDate: string): RouteDecision {
  const explicitDate = extractExplicitDate(question);
  const effectiveDate = explicitDate ?? selectedPolicyDate;
  const dateSource = explicitDate ? 'question_explicit' : 'selected_policy_date';
  const explicitForms = extractExplicitForms(question);
  const isTakeAllComersRule = TAKE_ALL_COMERS_PATTERNS.test(question);

  // 1. Check jurisdiction (note: driving/renting in the US on an Ontario policy is still Ontario!)
  const mentionsOntario = /\b(ontario|oap\s*1|opcf|fsra|toronto|waterloo|ottawa|brampton|mississauga|sabs|ribo)\b/i.test(
    question,
  );
  const isTravelToUsOrMexico =
    /\b(drive|driving|rent|renting|vacation|trip|road\s+trip)\b/i.test(question) &&
    /\b(us|usa|united\s+states|florida|new\s+york|mexico|europe)\b/i.test(question);

  for (const prov of OTHER_PROVINCE_PATTERNS) {
    if (prov.re.test(question) && !isTravelToUsOrMexico) {
      // Allow cross-border questions ONLY if clearly asking about an Ontario policy
      if (!mentionsOntario || /\b(icbc|saaq|sgi|mpi|spf\s*1|qpf\s*1|sef\s*\d+)\b/i.test(question)) {
        return {
          jurisdiction: 'OTHER_PROVINCE',
          detectedJurisdictionLabel: prov.label,
          lineOfBusiness: 'auto',
          effectiveDate,
          dateSource,
          explicitForms,
          detectedFamilies: [],
          outOfCorpusReason: `This question asks about ${prov.label} auto insurance rules, but this corpus indexes official FSRA Ontario auto insurance wordings (OAP 1, OPCF endorsements, SABS) only.`,
          missingDocumentNeeded: prov.missingDoc,
          missingFactPrompts: [],
          isTakeAllComersRule: false,
        };
      }
    }
  }

  // 2. Check out-of-line-of-business (Property / Homeowners / Commercial Specialty)
  // Exception: Take-All-Comers explicitly mentions refusing auto quotes for not buying a property/home policy.
  if (PROPERTY_PATTERNS.test(question) && !isTakeAllComersRule) {
    return {
      jurisdiction: 'ON',
      detectedJurisdictionLabel: 'Ontario (ON)',
      lineOfBusiness: 'property',
      effectiveDate,
      dateSource,
      explicitForms,
      detectedFamilies: [],
      outOfCorpusReason:
        'This question involves Ontario homeowners or property insurance (water/flood/building underwriting), which is outside this official FSRA Ontario Auto (OAP 1 / OPCF / SABS) corpus.',
      missingDocumentNeeded:
        'Carrier-specific Homeowners Policy Wording (e.g., IBC 1155), Overland Water / Sewer Backup Endorsements, and Private Underwriting & Flood-Zone Eligibility Manual',
      missingFactPrompts: [],
      isTakeAllComersRule: false,
    };
  }

  if (COMMERCIAL_SPECIALTY_PATTERNS.test(question)) {
    return {
      jurisdiction: 'ON',
      detectedJurisdictionLabel: 'Ontario (ON)',
      lineOfBusiness: 'commercial_specialty',
      effectiveDate,
      dateSource,
      explicitForms,
      detectedFamilies: [],
      outOfCorpusReason:
        'This question asks about commercial/specialty lines (e.g., CGL, OAP 4 Garage, long-haul trucking, cyber, life, or travel) outside standard personal lines OAP 1.',
      missingDocumentNeeded:
        'Applicable Commercial / Specialty Policy Wording (e.g., OAP 4 Garage Policy, CGL Wording) and Carrier Underwriting Manual',
      missingFactPrompts: [],
      isTakeAllComersRule: false,
    };
  }

  // 3. Check carrier-specific private appetite / pricing questions (unless Take-All-Comers statutory rule!)
  if (CARRIER_APPETITE_PATTERNS.test(question) && !isTakeAllComersRule) {
    return {
      jurisdiction: 'ON',
      detectedJurisdictionLabel: 'Ontario (ON)',
      lineOfBusiness: 'auto',
      effectiveDate,
      dateSource,
      explicitForms,
      detectedFamilies: [],
      outOfCorpusReason:
        'This question asks for a private carrier\'s proprietary underwriting appetite, surcharge rule, or exact dollar rate quote, which cannot be answered from public statutory OAP 1 / FSRA policy wordings.',
      missingDocumentNeeded:
        'Carrier-Specific Private Underwriting Manual, Filed FSRA Rating Algorithm / Rate Guide, and Carrier Eligibility Bulletins',
      missingFactPrompts: [],
      isTakeAllComersRule: false,
    };
  }

  // 4. Classify coverage families
  const detectedFamilies: CoverageFamily[] = [];
  for (const rule of FAMILY_RULES) {
    if (rule.patterns.some((p) => p.test(question))) {
      detectedFamilies.push(rule.family);
    }
  }

  // Missing-fact prompts for conditional SABS or OPCF 49 nuances
  const missingFactPrompts: string[] = [];
  const qLower = question.toLowerCase();
  if (
    detectedFamilies.includes('sabs_accident_benefits') &&
    effectiveDate >= '2026-07-01' &&
    !/\b(new\s+policy|brand\s+new|first[- ]time|renew(al|ing|ed)|existing\s+policy|passenger|pedestrian)\b/i.test(
      qLower,
    )
  ) {
    missingFactPrompts.push(
      'Confirm whether this is a brand-new policy issued on/after July 1, 2026 (optional SABS must be actively selected) or an existing policy renewing on/after July 1, 2026 (pre-July 2026 SABS deemed to continue unless declined in writing under OPCF 47R).',
    );
  }

  if (
    detectedFamilies.includes('non_owned_rental') &&
    !/\b(gvwr|4,?500|kg|u[- ]?haul|moving\s+truck|sedan|suv|van|excluded)\b/i.test(qLower)
  ) {
    missingFactPrompts.push(
      'Verify the rental vehicle GVWR is 4,500 kg or less, the rental term is 30 days or less, and no Excluded Driver (OPCF 28A) will operate it.',
    );
  }

  return {
    jurisdiction: 'ON',
    detectedJurisdictionLabel: 'Ontario (ON)',
    lineOfBusiness: detectedFamilies.length > 0 ? 'auto' : 'unknown',
    effectiveDate,
    dateSource,
    explicitForms,
    detectedFamilies,
    outOfCorpusReason:
      detectedFamilies.length === 0
        ? 'No indexed official FSRA Ontario auto wording or endorsement matched this question with sufficient confidence.'
        : null,
    missingDocumentNeeded:
      detectedFamilies.length === 0
        ? 'Carrier-specific underwriting manual or applicable provincial policy wording'
        : null,
    missingFactPrompts,
    isTakeAllComersRule,
  };
}
