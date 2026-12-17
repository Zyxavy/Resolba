# Data governance and privacy

Resolba will show what citizens reported and what agencies did while protecting reporter identities. Before taking real submissions, the operator must establish who is responsible for the data, what Resolba may collect, and when it must remove records.

The operator and Data Protection Officer will review this draft. Philippine RA 10173 implementing rules (R08) and EO 126 (R09) inform the design. Confirm the controller, processor, jurisdiction, lawful basis and records obligations before collecting real data. Confirm the data license separately from the software license. Legal compliance certification is pending.

## What data we handle and who can see it

| Data class | Purpose | Public | Authorized reviewer | Restricted |
|---|---|---|---|---|
| Official source record | identify project and provenance | approved source refs/title/stage | full permitted source | license-restricted raw records |
| Original report | triage, response | never raw; approved summary only | assigned case staff as necessary | unsafe content restricted |
| Contact | receipt recovery, opt-in updates | never | not by default | designated support only |
| Private tracking credential | authenticate reporter | never | never | hashed digest only, system |
| Original photo / precise device GPS | assess evidence | never by default | authorized evidence reviewer | sensitive material and legal holds |
| Redacted derivative / asset location | public accountability | approved only, safety-reviewed | approved and contextual data | original still restricted |
| Agency response | disposition history | approved agency attribution and reason | original permitted response | sensitive response details |
| Audit/security | integrity, incident handling | safe correction/redaction event | scoped action metadata | security logs and access events |

Use purpose-specific access; assign data owner, processor, lawful basis, notice, storage, sharing recipient and retention for each class in a processing register. No compulsory contact, device fingerprint or location permission. Do not use personal data for model training, analytics advertising or unrelated investigations. If optional contact consent is applicable, document it separately, allow withdrawal, and do not make it a condition of reporting. A citizen's agreement is not authorization to publish third-party faces or private residences.

## Privacy impact assessment before pilot

Map flow from browser, portal and Bisto to storage, reviewers, agency and public. Identify retaliation, doxxing, incidental PII, linkability, location inference, children, sensitive facilities, abuse and third-party exports. Assess necessity/proportionality per field, mitigation, residual risk, owner and approval. Obtain partner sharing agreement and vendor processing terms, hosting location and access conditions. Name a contact for access, correction, objection, deletion/blocking and complaints; verify requester without overcollection. Record decision and response; DPO resolves applicable timelines and exemptions. No live data until signed approval.

## Hosting review for the Leyte pilot

Before a live deployment, the operator and its Data Protection Officer should record which organization controls the original report, which office holds the referral and which organization approves publication. Ask the originating agency to classify the records it handles. A public budget listing and a private complaint about it need separate decisions.

[Executive Order 119, sections 1, 2, 5, 7, 8 and 15](https://lawphil.net/executive/execord/eo2026/eo_119_2026.html) sets different residency rules for government data by classification. It addresses government use of private providers and a phased transition. An agency that classifies data as Confidential generally needs domestic storage. The order describes an exception with prior committee approval and safeguards. It permits secure cloud storage for some other classes under specified conditions. Ask the agency to confirm applicability, current guidance and cross-border obligations. Do not assume every community draft is government data or that every cloud location qualifies.

Use [National Privacy Commission Circular 2023-06](https://privacy.gov.ph/wp-content/uploads/2024/03/NPC-Circular-Repeal-16-01-Signed.pdf), especially sections 4, 5 and 21, to review the privacy impact assessment and continuity plan. The [Commission's FAQ](https://privacy.gov.ph/wp-content/uploads/2024/12/v12-19-2024_FAQ-NPC-Circular-2023-06_NNJ_JDN.pdf) explains the scope for public and private organizations.

For G1, record the operator, processor, purpose, lawful basis, classification where applicable, permitted locations, subprocessors, retention and deletion evidence for each copy. Include the browser, logs, quarantine, backups, monitoring and support access. For G3, test restore, withdrawal and response to a disclosure. Repeat the review before sharing a phone number, using imagery or changing the host. Obtain separate approval for procurement and processing.

## Our proposed data retention schedule for discussion

These are proposed retention defaults. Records law, agency policy and legal holds take precedence under documented authority.

| Record | Proposed review/deletion trigger |
|---|---|
| Abandoned local drafts / unused upload sessions | 7 days / 24 hours respectively |
| Rejected quarantine uploads | 7 days after review unless approved evidence hold |
| Original report and evidence | review 90 days after administrative closure; retain only justified case record |
| Optional contact | delete 30 days after final follow-up/unsubscribe unless recovery or legal purpose persists |
| Operational security logs | 90 days subject to risk and investigation |
| Approved case projection | review annually; preserve lawful nonpersonal history |
| Backups | rolling 30 days; deletion applied on restore; legal holds separately managed |

Preview which records the retention job would delete. Obtain authorization, remove affected objects and versions, purge caches, and keep a minimal deletion marker. Record export withdrawals and corrections in the manifest. Follow approved schedules for government records. Each legal hold needs an approver, a scope and an end or review date. Keep audit events minimal and remove identifying details where possible. Limit exports to the minimum approved data because downloaded copies cannot be recalled.

## How we approve and publish information

Reviewer sanitizes narrative, removes names and personal addresses, examines photos for faces/plates/home details, generalizes exact reporter coordinates, verifies organization names and source stage. Separate approval on sensitive cases; approved public view uses allowlisted fields, never unrestricted combinations of database records. An emergency withdrawal hides affected record/media/export, invalidates caches, logs safe reason; investigate and publish corrected version only after approval. For official COMPASS (government budget, procurement and project data platform) covered-data redaction coordinate with responsible agency on its required exception log; Resolba must not claim authority to decide statutory disclosure exemptions. Public data license approved per dataset; do not assume citizen copyright transfer. Provide reporting/takedown contact, terms and privacy notice in English and Filipino. No unrestricted original evidence licensing.

## Device-local data and cache policy

We treat offline drafts, GPS (Global Positioning System) coordinates, photo files and recovery tokens as sensitive information stored on the citizen's device. Explicitly inform citizens that browser data can be visible to others with device access, can be evicted or lost, and is not an official submission. Offer online-only/shared-device mode; only persist sensitive fields and the per-report credential after informed opt-in. Provide delete per draft and clear all local data, expire abandoned drafts after the proposed 7 days on next app access (not a guaranteed timer while closed), and remove synchronized evidence/draft payloads after confirmed receipt and successful attachment handling. We will not remove pending evidence without warning; preserve only a user-elected tracking credential or instruct safe external recovery. Device storage deletion does not delete an already received report. We never cache staff/private API (application programming interface) responses, tokens, contact, original photos or public case/media snapshots in service-worker Cache Storage. Keep public cases network-only initially to honor withdrawal; shell and versioned static assets only, with explicitly approved nonsensitive lookup records and freshness labels. Storage encryption is not a substitute for device security or preventing XSS; no claim of guaranteed at-rest browser encryption. Add local device exposure, retention/eviction, shared-device testing, cache purge and evidence transformation to the PIA (Privacy Impact Assessment) before live use.

## Abbreviations used in this document

**COMPASS** (government budget, procurement and project data platform); **DPO** (Data Protection Officer); **PIA** (Privacy Impact Assessment); **PII** (personally identifiable information); **API** (application programming interface); **GPS** (Global Positioning System); **EO** (Executive Order); **RA** (Republic Act); **XSS** (cross-site scripting).

For explanations of these and other technical terms, see our [glossary](glossary.md).
