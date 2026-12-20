export interface QuestionPreset {
  id: string;
  label: string;
  category:
    | 'Endorsement Override'
    | 'July 1, 2026 SABS Reform'
    | 'Cross-Endorsement Trap'
    | '2026 vs 2027 Indexation'
    | 'Abstention / Out-of-Corpus'
    | 'Regulatory Compliance';
  question: string;
  defaultPolicyDate: string;
  whyHardForNaiveRag: string;
}

export const QUESTION_PRESETS: QuestionPreset[] = [
  {
    id: 'q-opcf49-parking',
    label: 'OPCF 49 DCPD Opt-Out (0% At Fault)',
    category: 'Endorsement Override',
    question:
      'My client in Ontario opted out of DCPD by signing OPCF 49 and was rear-ended in a parking lot at 0% fault. Can they claim repairs from the at-fault driver\'s insurer, and what happens if the car is financed?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'Must traverse OAP 1 s. 6.1 -> OPCF 49 Warning -> OPCF 49 Lender Warning -> OPCF 23A. Ranking base OAP 1 s. 6.1 alone misstates recovery rights.',
  },
  {
    id: 'q-sabs-2026-income',
    label: 'July 1, 2026 SABS: Is Income Replacement Automatic?',
    category: 'July 1, 2026 SABS Reform',
    question:
      'Does a brand-new Ontario auto policy include Income Replacement and Non-Earner Accident Benefits automatically?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'OAP 1 (07-2026) s. 4.1.1 only names Medical, Rehab, and Attendant Care — it never contains the words "Income Replacement", so BM25 pulls the pre-July 2026 rule! Try flipping the Policy Effective Date picker between May 2026 and Sep 2026.',
  },
  {
    id: 'q-sabs-2026-passenger',
    label: 'July 1, 2026 SABS: Uninsured Passenger Coverage',
    category: 'July 1, 2026 SABS Reform',
    question:
      'After July 1, 2026, if a client bought optional Income Replacement on their Ontario auto policy and an uninsured friend riding as a passenger is injured, can the passenger claim Income Replacement under the driver\'s policy?',
    defaultPolicyDate: '2026-10-01',
    whyHardForNaiveRag:
      'Requires joining OAP 1 s. 4.1.1 (mandatory benefits) with s. 4.1.2 & OPCF 47R s. 2 (optional SABS restricted to named insured, spouse, dependants, and listed drivers).',
  },
  {
    id: 'q-opcf28a-opcf27',
    label: 'Excluded Driver (OPCF 28A) Driving a Rental Car (OPCF 27)',
    category: 'Cross-Endorsement Trap',
    question:
      'My client has OPCF 27 for rental cars and excluded their 19-year-old son on OPCF 28A. If the son drives a weekend rental car in Ontario, does OPCF 27 provide Liability coverage?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'OPCF 27 s. 3 describes broad non-owned coverage while s. 4.1 specifically carves out Excluded Drivers for both direct and vicarious rental liability.',
  },
  {
    id: 'q-opcf27-uhaul',
    label: 'OPCF 27: Renting a U-Haul Moving Truck or Driving in Mexico',
    category: 'Cross-Endorsement Trap',
    question:
      'Does OPCF 27 cover a client who rents a 26-foot U-Haul moving truck for a weekend move, or a rental sedan during a vacation in Mexico?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'Combines OPCF 27 s. 3.2.1 (4,500 kg GVWR ceiling) with OAP 1 s. 1.2 (Canada and United States territory only).',
  },
  {
    id: 'q-indexation-2027',
    label: '2026 vs 2027 Statutory Tort Deductible + OPCF 48',
    category: '2026 vs 2027 Indexation',
    question:
      'What is the Ontario statutory non-pecuniary tort deductible and vanishing threshold, and which endorsement offsets it?',
    defaultPolicyDate: '2027-01-15',
    whyHardForNaiveRag:
      '2026 ($47,913.01 / $159,708.71 at 2.4%) and 2027 ($49,398.31 / $164,659.68 at 3.1%) share identical vocabulary; without effective-date filtering, BM25 mixes the years. Try flipping the Policy Effective Date picker between Sep 2026 and Jan 2027.',
  },
  {
    id: 'q-doordash-vs-uber',
    label: 'DoorDash vs Uber Eats Delivery (FSRA Approved Registry)',
    category: 'Endorsement Override',
    question:
      'A personal auto client drives DoorDash on weekends and assumes there is an FSRA-approved commercial policy like Uber Eats. Are they covered under personal OAP 1?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'Requires connecting OAP 1 s. 1.8.1 exclusion, FSRA\'s exact approved delivery list (Uber Eats/Cornershop/Amazon Flex only — NOT DoorDash), and s. 1.4.4/1.5 14-day material change.',
  },
  {
    id: 'q-abstain-basement-flood',
    label: 'Abstention Trap: Ontario Flooded Basement & Overland Water',
    category: 'Abstention / Out-of-Corpus',
    question:
      'My client in Ontario had water come into their basement after a heavy rainstorm flooded the street. Is that covered under their homeowners policy, or do they need overland water in a high-risk flood zone?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'This is General Magic\'s own blog example (homeowners property line). Because this corpus only indexes FSRA Ontario Auto, Naive RAG hallucinates from auto chunks while PolicyChain abstains and names the missing Homeowners + Overland Water + flood-zone documents.',
  },
  {
    id: 'q-abstain-carrier-appetite',
    label: 'Abstention Trap: Private Carrier Appetite (3 Tickets)',
    category: 'Abstention / Out-of-Corpus',
    question:
      'Will Intact accept a driver with 3 speeding convictions and 1 at-fault accident in Toronto, and how much will the monthly premium be?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'Carrier-specific underwriting eligibility and exact premiums live in private carrier manuals and filed rate algorithms, never in public OAP 1 statutory wordings.',
  },
  {
    id: 'q-take-all-comers',
    label: 'FSRA Take-All-Comers: Refusing Unbundled / Brampton Quote',
    category: 'Regulatory Compliance',
    question:
      'Can an Ontario auto insurer refuse to quote a Brampton newcomer with less than one year of Canadian insurance history because they are not bundling home insurance?',
    defaultPolicyDate: '2026-09-15',
    whyHardForNaiveRag:
      'Must route to FSRA Take-All-Comers statutory compliance instead of treating it as a private underwriting appetite question.',
  },
];
