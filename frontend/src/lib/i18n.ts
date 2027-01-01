/**
 * English and Filipino UI copy aligned with docs/technical/ux.md#copy-and-interaction-guidance.
 * Note: Filipino labels are drafts for native speaker review before pilot (ux.md).
 */

import type { Language } from './types';

export interface CopyBundle {
  appName: string;
  prototypeBanner: string;
  navReport: string;
  navTrack: string;
  navPublicCases: string;
  navSaved: string;
  navDownloadData: string;
  langLabel: string;
  skipToContent: string;

  // Report form
  reportHeading: string;
  nonEmergencyNotice: string;
  safePlaceNotice: string;
  editingInMemory: string;
  whereLabel: string;
  whereHelp: string;
  sitePlaceholder: string;
  contractLabel: string;
  contractHelp: string;
  lookupToggle: string;
  datasetLabel: string;
  projectKeyLabel: string;
  projectKeyHelp: string;
  lookupAction: string;
  changeProject: string;
  continueWithoutProject: string;
  simulatedLocationDenied: string;
  simulateLocationBtn: string;
  locationDeniedMsg: string;
  categoryLabel: string;
  categoryDefect: string;
  categoryLocationMismatch: string;
  descriptionLabel: string;
  descriptionHelp: string;
  whenLabel: string;
  whenDateLabel: string;
  whenTimeLabel: string;
  whenHelp: string;
  photoLabel: string;
  photoHelp: string;
  removePhoto: string;
  reviewAction: string;
  saveDraftAction: string;
  editReportAction: string;

  // Validation errors (exact wording from ux.md)
  errorSummaryHeading: string;
  errMissingSiteOrRef: string;
  errMissingCategory: string;
  errDescriptionShort: string;
  errDescriptionLong: (excess: number) => string;
  errObservedIncomplete: string;
  errUnsupportedDataset: string;

  // Suggestions
  suggestionsHeading: string;
  suggestObservedToo: string;
  suggestAddEvidence: string;
  suggestDifferentIssue: string;

  // Review & consent & shared phone (exact wording from ux.md)
  reviewHeading: string;
  reviewPrivacyNotice: string;
  sharedPhoneWarning: string;
  sendReportAction: string;
  saveAndQueueAction: string;
  consentDraftLabel: string;
  consentQueueLabel: string;
  consentCredentialLabel: string;
  randomnessUnavailableWarning: string;

  // Device states (exact wording from ux.md)
  stateDraft: string;
  stateQueued: string;
  stateSending: string;
  stateConfirmedRefusal: string;
  stateResultUnknown: string;
  stateNeedsAttention: string;
  stateReceived: string;
  checkForReceipt: string;
  resumeSending: string;
  sendNow: string;
  cancelSending: string;
  clearSession: string;
  clearAllLocal: string;
  clearLocalWarning: string;

  // Receipt & recovery (exact wording from ux.md)
  receiptHeading: string;
  receiptSavedPendingOffice: string;
  receiptCheckTracking: string;
  receiptReferenceLabel: string;
  receiptTimeLabel: string;
  recoveryCodeLabel: string;
  saveRecoveryCode: string;
  revealCode: string;
  hideCode: string;
  copyCode: string;
  copyReference: string;
  recoveryCodeRiskNote: string;
  recoveryUnresolvedMsg: string;
  operationGoneMsg: string;
  operationConflictMsg: string;
  trackThisReport: string;
  photoReceivedForReview: string;
  retryPhoto: string;
  continueWithoutPhoto: string;

  // Tracking & follow-up
  trackHeading: string;
  trackButton: string;
  trackErrorGeneric: string;
  noUpdatesYet: string;
  followUpHeading: string;
  followUpSubmittedMsg: string;
  confirmRepair: string;
  disputeRepair: string;
  clarificationKind: string;
  correctionKind: string;
  appealKind: string;

  // Public cases & downloads
  publicCasesHeading: string;
  noPublicCasesMatch: string;
  couldNotLoadPublicCases: string;
  caseUnavailable: string;
  agencyReportsFixed: string;
  independentCheckPending: string;
  independentConfirmed: string;
  independentDisputed: string;
  adminClosureLabel: string;
  dataHeading: string;
  downloadJson: string;
  downloadCsv: string;
  retryAction: string;
  backAction: string;
}

const EN: CopyBundle = {
  appName: 'Resolba',
  prototypeBanner:
    'Local Svelte 5 prototype (B04/B25) using fictional simulated responses — no reports are sent to any government agency.',
  navReport: 'Report a problem',
  navTrack: 'Track a report',
  navPublicCases: 'Public cases',
  navSaved: 'Saved on this device',
  navDownloadData: 'Download data',
  langLabel: 'Language',
  skipToContent: 'Skip to main content',

  reportHeading: 'What did you see?',
  nonEmergencyNotice:
    'Resolba handles non-emergency public works concerns. For immediate danger or emergencies, contact your local emergency service.',
  safePlaceNotice:
    'Describe what you observed from a safe place. Never revisit a hazardous site to take a photo or confirm a repair.',
  editingInMemory: 'This report is only open in this tab.',
  whereLabel: 'Where did you see it?',
  whereHelp:
    'Describe the site (up to 500 characters), or enter a project or contract reference below. No map or location permission is required.',
  sitePlaceholder: 'Example: Loose railing at the east entrance of the footbridge',
  contractLabel: 'Claimed contract number (optional)',
  contractHelp: 'Up to 100 characters. Exact spelling and leading zeros are preserved.',
  lookupToggle: 'Look up an exact project reference (optional)',
  datasetLabel: 'Dataset',
  projectKeyLabel: 'Project key',
  projectKeyHelp: 'Preserve leading zeros (for example, 00042 or 00108 in local fixtures).',
  lookupAction: 'Look up project',
  changeProject: 'Change project',
  continueWithoutProject: 'Continue without a project',
  simulatedLocationDenied: 'Location permission check (B25 simulation — no GPS collected)',
  simulateLocationBtn: 'Test denied location permission',
  locationDeniedMsg:
    'Location access is denied. No coordinates were collected — describe the site in text above to continue.',
  categoryLabel: 'What is the problem? (required)',
  categoryDefect: 'Construction defect',
  categoryLocationMismatch: 'The project location looks wrong',
  descriptionLabel: 'What did you notice? (required)',
  descriptionHelp:
    'Write 5 to 4,000 characters. Omit personal names, phone numbers, or private addresses.',
  whenLabel: 'When did you see it? (optional)',
  whenDateLabel: 'Observation date',
  whenTimeLabel: 'Observation time (Philippine time)',
  whenHelp: 'Leave both blank if unsure. Receipt time is recorded separately.',
  photoLabel: 'Add a photo (optional, up to 3 JPEG or PNG files)',
  photoHelp:
    'Maximum 10 MB and 25 megapixels each. A smaller EXIF-stripped copy is previewed before sending. Your written report stays valid even if photos fail.',
  removePhoto: 'Remove photo',
  reviewAction: 'Review report',
  saveDraftAction: 'Save draft',
  editReportAction: 'Edit report',

  errorSummaryHeading: 'Please fix the following before continuing:',
  errMissingSiteOrRef: 'Describe the site or enter a project or contract reference.',
  errMissingCategory: 'Choose the issue that best describes what you saw.',
  errDescriptionShort: 'Describe the problem in at least five characters.',
  errDescriptionLong: (excess: number) =>
    `Your description is ${excess} character${excess === 1 ? '' : 's'} over the 4,000-character limit.`,
  errObservedIncomplete: 'Enter the date and time you observed it, or leave both blank.',
  errUnsupportedDataset:
    'That dataset is not supported. Describe the site or choose a supported dataset.',

  suggestionsHeading: 'Approved public cases matching this project',
  suggestObservedToo: 'I observed this too',
  suggestAddEvidence: 'Add supporting evidence',
  suggestDifferentIssue: 'Report a different issue',

  reviewHeading: 'Review your report',
  reviewPrivacyNotice:
    'Staff review your submission privately and may approve a separate, redacted public summary. Raw submissions and recovery codes are never published.',
  sharedPhoneWarning:
    'Keep this tab open until you get a receipt. If you close it first, the recovery code alone cannot retrieve the receipt.',
  sendReportAction: 'Send report',
  saveAndQueueAction: 'Save and send when online',
  consentDraftLabel:
    'Save this draft on this device (others with access to this phone could read saved text and photos, and the browser may evict storage).',
  consentQueueLabel: 'Authorize this device to queue and retry sending this report when online.',
  consentCredentialLabel:
    'Store the private recovery credential on this device until this report is received and any pending photos are resolved.',
  randomnessUnavailableWarning:
    'This browser cannot generate a cryptographically secure recovery code. Sending and queueing are disabled; your text remains editable so you can copy it or try a supported browser.',

  stateDraft: 'Saved on this device',
  stateQueued: 'Waiting to send',
  stateSending: 'Sending report',
  stateConfirmedRefusal: 'Resolba did not save this submission. Your text is still here.',
  stateResultUnknown: 'We could not confirm receipt.',
  stateNeedsAttention: 'Needs attention',
  stateReceived: 'Received by Resolba',
  checkForReceipt: 'Check for receipt',
  resumeSending: 'Resume sending',
  sendNow: 'Send now',
  cancelSending: 'Cancel sending',
  clearSession: 'Clear this session',
  clearAllLocal: 'Clear all local data',
  clearLocalWarning:
    'Clearing local data deletes drafts, queued items, and saved previews on this device. It cannot withdraw a report already received by Resolba.',

  receiptHeading: 'Report receipt',
  receiptSavedPendingOffice: 'Resolba saved your report. The office has not acknowledged it yet.',
  receiptCheckTracking: 'Check tracking for the latest office response.',
  receiptReferenceLabel: 'Receipt reference (22 characters, case-sensitive)',
  receiptTimeLabel: 'Received by Resolba (Philippine time)',
  recoveryCodeLabel: 'Private recovery code',
  saveRecoveryCode: 'Save recovery code',
  revealCode: 'Reveal recovery code',
  hideCode: 'Hide recovery code',
  copyCode: 'Copy recovery code',
  copyReference: 'Copy reference',
  recoveryCodeRiskNote:
    'Anyone with both the reference and recovery code can open this report. Losing the only copy of the recovery code may permanently prevent private access.',
  recoveryUnresolvedMsg:
    'We could not find a receipt. Your report may still be processing. Check again before filing another report.',
  operationGoneMsg:
    'Your report may already have reached Resolba. Check for a saved receipt before filing again.',
  operationConflictMsg:
    'The original report details and operation key are required to check this receipt. Never retry edited text under the old key.',
  trackThisReport: 'Track this report',
  photoReceivedForReview: 'Photo received for review',
  retryPhoto: 'Retry photo upload',
  continueWithoutPhoto: 'Continue without it',

  trackHeading: 'Track a report',
  trackButton: 'Check private status',
  trackErrorGeneric: 'We could not open this report. Check the reference and recovery code.',
  noUpdatesYet: 'No updates yet.',
  followUpHeading: 'Send a private follow-up',
  followUpSubmittedMsg: 'A reviewer will check your observation.',
  confirmRepair: 'Confirm the repair',
  disputeRepair: 'Dispute the repair',
  clarificationKind: 'Add clarification',
  correctionKind: 'Submit correction',
  appealKind: 'Appeal review decision',

  publicCasesHeading: 'Public cases',
  noPublicCasesMatch: 'No public cases match',
  couldNotLoadPublicCases: 'We could not load public cases',
  caseUnavailable: 'This case is unavailable.',
  agencyReportsFixed: 'Agency reports fixed',
  independentCheckPending: 'Independent check pending',
  independentConfirmed: 'Independently confirmed',
  independentDisputed: 'Repair disputed',
  adminClosureLabel: 'Administrative closure',
  dataHeading: 'Download public case data',
  downloadJson: 'Verify and download JSON',
  downloadCsv: 'Verify and download CSV',
  retryAction: 'Retry',
  backAction: 'Back',
};

const FIL: CopyBundle = {
  ...EN,
  prototypeBanner:
    'Lokal na Svelte 5 prototype (B04/B25) na may kathang-isip na tugon — walang ulat na ipinapadala sa alinmang ahensya.',
  navReport: 'Mag-ulat ng problema',
  navTrack: 'Subaybayan ang ulat',
  navPublicCases: 'Mga pampublikong kaso',
  navSaved: 'Naka-save sa device na ito',
  navDownloadData: 'Mag-download ng datos',
  langLabel: 'Wika',
  skipToContent: 'Laktawan patungo sa pangunahing nilalaman',

  reportHeading: 'Ano ang iyong nakita?',
  nonEmergencyNotice:
    'Ang Resolba ay para sa mga hindi-emergency na usapin sa pampublikong proyekto. Para sa agarang panganib, tumawag sa lokal na emergency service.',
  safePlaceNotice:
    'Ilarawan ang iyong nakita mula sa ligtas na lugar. Huwag bumalik sa mapanganib na lugar para kumuha ng larawan.',
  editingInMemory: 'Bukas lamang ang ulat na ito sa tab na ito.',
  whereLabel: 'Saan mo ito nakita?',
  whereHelp:
    'Ilarawan ang lugar (hanggang 500 karakter), o maglagay ng reference ng proyekto o kontrata. Hindi kailangan ng mapa o lokasyon.',
  categoryLabel: 'Ano ang problema? (kinakailangan)',
  categoryDefect: 'Depekto sa konstruksyon',
  categoryLocationMismatch: 'Mukhang mali ang lokasyon ng proyekto',
  descriptionLabel: 'Ano ang iyong napansin? (kinakailangan)',
  whenLabel: 'Kailan mo ito nakita? (opsyonal)',
  photoLabel: 'Magdagdag ng larawan (opsyonal, hanggang 3 JPEG o PNG)',
  reviewAction: 'Suriin ang ulat',
  saveDraftAction: 'I-save ang draft',
  editReportAction: 'I-edit ang ulat',

  reviewHeading: 'Suriin ang iyong ulat',
  sendReportAction: 'Ipadala ang ulat',
  saveAndQueueAction: 'I-save at ipadala kapag online',

  stateDraft: 'Naka-save sa device na ito',
  stateQueued: 'Naghihintay na maipadala',
  stateSending: 'Ipinapadala ang ulat',
  stateConfirmedRefusal:
    'Hindi na-save ng Resolba ang pagpapadalang ito. Narito pa rin ang iyong teksto.',
  stateResultUnknown: 'Hindi namin makumpirma ang resibo.',
  stateNeedsAttention: 'Kailangan ng pansin',
  stateReceived: 'Natanggap na ng Resolba',
  checkForReceipt: 'Tingnan kung may resibo',
  resumeSending: 'Ipagpatuloy ang pagpapadala',
  sendNow: 'Ipadala ngayon',
  cancelSending: 'Kanselahin ang pagpapadala',
  clearSession: 'Burahin ang sesyong ito',
  clearAllLocal: 'Burahin lahat ng lokal na datos',

  receiptHeading: 'Resibo ng ulat',
  receiptSavedPendingOffice:
    'Na-save ng Resolba ang iyong ulat. Hindi pa ito kinukumpirma ng tanggapan.',
  saveRecoveryCode: 'I-save ang recovery code',
  trackThisReport: 'Subaybayan ang ulat na ito',

  trackHeading: 'Subaybayan ang ulat',
  trackButton: 'Tingnan ang pribadong estado',
  noUpdatesYet: 'Wala pang bagong update.',
  confirmRepair: 'Kumpirmahin ang pag-aayos',
  disputeRepair: 'Tutulan ang pag-aayos',

  publicCasesHeading: 'Mga pampublikong kaso',
  agencyReportsFixed: 'Iniulat ng ahensya na naayos na',
  independentCheckPending: 'Naghihintay ng hiwalay na pagsusuri',
  dataHeading: 'Mag-download ng datos ng pampublikong kaso',
  retryAction: 'Subukan muli',
  backAction: 'Bumalik',
};

export function getCopy(lang: Language): CopyBundle {
  return lang === 'fil' ? FIL : EN;
}
