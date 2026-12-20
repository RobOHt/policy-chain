import type { BindSchedule, EoScenarioPreset } from './types';

const BASE_CLEAN_SCHEDULE: BindSchedule = {
  policyEffectiveDate: '2026-09-15',
  isRenewal: false,
  isFinancedOrLeased: false,
  hasCollisionOrAllPerils: true,
  hasOpcf49OptOut: false,
  hasOpcf49SignedForm: false,
  hasOpcf28aExcludedDriver: false,
  hasOpcf28aBothSignatures: false,
  hasOpcf27NonOwned: true,
  hasOpcf20RentalReplacement: true,
  hasOpcf43DepreciationWaiver: false,
  hasOpcf38ElectronicsScheduled: false,
  hasOptionalSabsIncomeReplacement: true,
  hasWrittenSabsDeclination: false,
  hasCommercialOrRideshareEndorsement: false,
  hasOpcf16Suspension: false,
  hasOpcf17Reinstatement: false,
};

export const EO_PRESETS: EoScenarioPreset[] = [
  {
    id: 'eo-opcf49-financed-trap',
    title: 'OPCF 49 DCPD Opt-Out on a Financed SUV',
    subtitle: 'Client asks for the cheapest quote and assumes the at-fault driver\'s insurer still pays',
    channel: 'Voice Call Transcript',
    transcript: [
      'Client: My monthly payments to the bank on this 2025 RAV4 are already tight, so drop DCPD with OPCF 49 to give me the cheapest possible rate.',
      'Client: I\'m a careful driver anyway — if someone rear-ends me and it\'s not my fault, the other guy\'s insurance will pay to fix it, right?',
      'Broker: Sure, I\'ll add OPCF 49 to bring the premium down and we\'ll bind it for September 15.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      isFinancedOrLeased: true,
      hasCollisionOrAllPerils: true,
      hasOpcf49OptOut: true,
      hasOpcf49SignedForm: false,
    },
  },
  {
    id: 'eo-sabs-2026-renewal',
    title: 'Post-July 1, 2026 Renewal Dropping Income Replacement',
    subtitle: 'Self-employed contractor renewing in October 2026 without signed OPCF 47R declination',
    channel: 'SMS / iMessage Thread',
    transcript: [
      'Client: Hey, my auto policy renews Oct 1, 2026 and the rate went up $28/month. Can we strip out whatever optional accident benefits are allowed now?',
      'Client: I\'m self-employed with no workplace benefits or disability insurance, so I can\'t afford to miss work, just trim whatever is non-essential.',
      'Agent: Got it — I removed Income Replacement to get the price down and queued the renewal.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      policyEffectiveDate: '2026-10-01',
      isRenewal: true,
      hasOptionalSabsIncomeReplacement: false,
      hasWrittenSabsDeclination: false,
    },
  },
  {
    id: 'eo-opcf28a-teen-rental',
    title: 'Excluded Driver (OPCF 28A) Unsigned + Emergency / Rental Use',
    subtitle: 'Parent excludes G2 teenage son but expects emergency and vacation rental driving',
    channel: 'Voice Call Transcript',
    transcript: [
      'Client: My 19-year-old son just got his G2 and lives at home, so let\'s put him as an excluded driver on OPCF 28A to avoid the rate jump.',
      'Client: He won\'t commute in it, maybe only in an emergency, and he might drive the rental car on our cottage trip.',
      'Broker: No problem, I\'ll send OPCF 28A for you to e-sign so we can bind today.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      hasOpcf28aExcludedDriver: true,
      hasOpcf28aBothSignatures: false,
      hasOpcf27NonOwned: true,
    },
  },
  {
    id: 'eo-doordash-electronics',
    title: 'DoorDash Delivery + $4,500 Custom Audio + No OPCF 20',
    subtitle: 'Unlisted delivery app (no FSRA blanket policy), aftermarket stereo, and expected loaner car',
    channel: 'SMS / iMessage Thread',
    transcript: [
      'Client: Quick update before we bind — I do DoorDash deliveries three evenings a week after my day job.',
      'Client: Also I put a $4,500 aftermarket stereo and speakers in the trunk, and I definitely need a rental car if I crash since I drive to client sites.',
      'Agent: Thanks for letting me know, standard personal auto with Comprehensive and Collision is ready to bind.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      hasOpcf20RentalReplacement: false,
      hasOpcf38ElectronicsScheduled: false,
      hasCommercialOrRideshareEndorsement: false,
    },
  },
  {
    id: 'eo-opcf16-spring-drive',
    title: 'Summer Car Pulled Out of Storage Without OPCF 17',
    subtitle: 'OPCF 16 suspension still active while client plans to drive tomorrow',
    channel: 'SMS / iMessage Thread',
    transcript: [
      'Client: Weather looks great — I\'m pulling my Miata out of storage and driving it tomorrow morning.',
      'Client: You can update the billing next week once I\'m back from Niagara.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      hasOpcf16Suspension: true,
      hasOpcf17Reinstatement: false,
    },
  },
  {
    id: 'eo-clean-bind',
    title: 'Clean Bind: Properly Endorsed New Vehicle (Zero E&O Flags)',
    subtitle: 'Personal commute only, OPCF 43 + OPCF 20 + OPCF 27 + optional SABS active',
    channel: 'Email Submission',
    transcript: [
      'Client: Confirming details for my brand-new 2026 Civic off the lot. Personal commuting only, no ridesharing or delivery, no other household drivers.',
      'Client: Please keep Income Replacement on SABS, include OPCF 43 Waiver of Depreciation, OPCF 20 rental replacement, and OPCF 27 for weekend rentals in Canada/US.',
    ].join('\n'),
    schedule: {
      ...BASE_CLEAN_SCHEDULE,
      policyEffectiveDate: '2026-09-15',
      isFinancedOrLeased: true,
      hasOpcf43DepreciationWaiver: true,
      hasOpcf20RentalReplacement: true,
      hasOpcf27NonOwned: true,
      hasOptionalSabsIncomeReplacement: true,
    },
  },
];
