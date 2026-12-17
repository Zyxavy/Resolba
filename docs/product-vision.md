# Product vision

Resolba gives citizens a way to report problems with Philippine public works. It brings related reports and evidence into a case, routes the case to the responsible office and gives the public a record of the outcome.

Kent leads product and technical design. Mayne leads frontend development and security. Partner responsibilities are pending agreement.

## Mission

Give each accepted case supporting evidence, a responsible office and a public history. Keep the agency's response and independent verification separate. Citizens can participate without knowing government structure or procurement identifiers.

## Value proposition

| User | Job to be done | Value |
|---|---|---|
| Citizen | Report a problem and know what happened | Tracking without compulsory account, safe evidence, plain-language response |
| Bisto monitor | Turn a field observation into action | Reuse evidence with permission; fewer duplicate visits; verified feedback |
| CFMC / district office | Receive actionable issues and respond efficiently | Consolidated cases, responsible assignments, official reference, no duplicate inbox where integration exists |
| BetterGov portal maintainer | Add reporting without maintaining a backend | Existing central-form link, standard references, optionally safe counts |
| DBM / researchers / public | Understand what was reported and addressed | Versioned public history and exports, provenance, honest metrics |

## What we will and will not build

Our initial scope includes non-emergency public works observations, contract or budget reference lookup, screening, prioritization and content review, routing, case tracking, agency decision and explanation, independent confirmation/disputes, reviewed location observations, public exports and integration adapters. Initial pilot in Leyte only, with willing partners.

We will not provide emergency dispatch, financial audit conclusions, determination of guilt, whistleblower witness protection, official engineering certification, budget-to-award inference, public rankings of contractors based on unreviewed complaints, nationwide operational rollout, mandated enforcement or replacement of official channels. A visible urgent safety notice instructs users to seek the proper emergency channel rather than waiting for Resolba.

## Guiding principles

- Interoperate before rebuilding; use the actual process of the CFMC (Citizens Feedback Management Center) and BetterGov's existing link contract (R02–R05).
- Reduce agency effort by consolidating duplicates without losing original submissions.
- Preserve provenance and label uncertainty. We never equate a proposed budget line with a completed contract.
- Keep government response, independent confirmation and publication as distinct decisions.
- Anonymous access, minimum disclosure and accessibility by default.
- Design for low-end phones and intermittent connections: progressive enhancement, low-data defaults, opt-in offline drafts and explicitly queued submission. A saved draft is not a received report.
- Prioritize real cases and safe handover over feature count.

## Success definition

Our goal is for one authorized pilot to demonstrate intake from a partner channel or direct form, matching or manual screening and prioritization, a real documented delivery to CFMC/DEO (District Engineering Office), an authentic agency response, a public sanitized timeline, and a safe independent confirmation or explicitly unconfirmed closure. We will demonstrate an approved data export to a COMPASS (government budget, procurement and project data platform) mentor or record that acceptance is still pending. We will run location checks on a small reviewed sample. Quantitative targets are in [pilot-plan.md](pilot-plan.md); they are targets, not results.

## Distinctions we must communicate clearly

Use `Saved on device` for a local draft and `Received by Resolba` once the server commits the report. Label citizen observations as submissions until review. Show `Sent` after transmission, `Delivered` after confirmed delivery, and `Acknowledged` after the agency accepts the case. Give `Agency resolved` and `Independently verified` separate labels. Identify coordinates as community observations or official records. Use `No response recorded` for missing response data and reserve conclusions about agency action for reviewed evidence. Label budget proposals and awarded contracts by their source stage. Use these terms in the interface, API, exports and screenshots.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DEO** (District Engineering Office); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **API** (application programming interface); **UI** (user interface).

For explanations of these and other technical terms, see our [glossary](glossary.md).
