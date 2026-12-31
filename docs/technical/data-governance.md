# Data governance and privacy

Resolba will show what citizens reported and what agencies did while protecting reporter identities. Before taking real submissions, the operator must establish who is responsible for the data, what Resolba may collect, and when it must remove records.

The operator and Data Protection Officer will review this draft. Philippine RA 10173 implementing rules (R08) and EO 126 (R09) inform the design. Confirm the controller, processor, jurisdiction, lawful basis and records obligations before collecting real data. Confirm the data license separately from the software license. Legal compliance certification is pending.

## What data we handle and who can see it

Treat prior ticket references, proof, replies and recipient links as private desk records. Restrict them to authorized staff for the case. A resident can see their own reviewed timeline and report-specific claim reference. Keep claim references, private ticket data, link IDs and personal relay times out of public data, analytics and shared office responses. Define separate access and expiry for [recovery records](operations.md#recovery-after-deletion-or-withdrawal) under Q06.

| Data class | Purpose | Public | Authorized reviewer | Restricted |
|---|---|---|---|---|
| Official source record | identify project and provenance | approved source refs/title/stage | full permitted source | license-restricted raw records |
| Original report including submitted reference and site context | triage, response | never raw; approved summary only | assigned case staff as necessary | unsafe content restricted |
| Contact | opt-in updates only in the proposed workflow, no private access | never | not by default | designated support only |
| Private tracking credential | authenticate reporter | never | never | hashed digest only, system |
| Original photo / precise device GPS | assess evidence | never by default | authorized evidence reviewer | sensitive material and legal holds |
| Redacted derivative / asset location | public accountability | approved only, safety-reviewed | approved and contextual data | original still restricted |
| Agency response | disposition history | approved agency attribution and reason | original permitted response | sensitive response details |
| Audit/security | integrity, incident handling | safe correction/redaction event | scoped action metadata | security logs and access events |

For each data class, record its owner, processor, purpose, lawful basis, notice, storage, recipients and retention. Grant access only for that purpose. Never require contact details, device fingerprints or location permission. Exclude personal data from training, advertising, unrelated analytics and unrelated investigations. Record optional contact consent separately and allow withdrawal. A reporter cannot authorize publication of someone else's face or home.

## Privacy impact assessment before pilot

Trace each field through the browser, partner portals, Bisto, storage, review, agency transfer and publication. Check whether anyone could identify or locate a person by combining fields. Consider retaliation, harassment, incidental personal data, children, sensitive facilities, abuse and third-party exports.

For each field, document necessity, proportionality, mitigation, remaining risk, owner and approval. Obtain sharing agreements, vendor processing terms, hosting locations and access conditions.

Name a contact for access, correction, objection, deletion, blocking and complaints. Verify the requester with the minimum necessary data. Record the decision and response. The Data Protection Officer determines deadlines and exemptions. Require signed approval before handling live data.

## Hosting review

Before a live deployment, the operator and its Data Protection Officer should record which organization controls the original report, which office holds the referral and which organization approves publication. Ask the originating agency to classify the records it handles. A public budget listing and a private complaint about it need separate decisions.

[Executive Order 119, sections 1, 2, 5, 7, 8 and 15](https://lawphil.net/executive/execord/eo2026/eo_119_2026.html) sets different residency rules for government data by classification. It addresses government use of private providers and a phased transition. An agency that classifies data as Confidential generally needs domestic storage. The order describes an exception with prior committee approval and safeguards. It permits secure cloud storage for some other classes under specified conditions. Ask the agency to confirm applicability, current guidance and cross-border obligations. Do not assume every community draft is government data or that every cloud location qualifies.

Use [National Privacy Commission Circular 2023-06](https://privacy.gov.ph/wp-content/uploads/2024/03/NPC-Circular-Repeal-16-01-Signed.pdf), especially sections 4, 5 and 21, to review the privacy impact assessment and continuity plan. The [Commission's FAQ](https://privacy.gov.ph/wp-content/uploads/2024/12/v12-19-2024_FAQ-NPC-Circular-2023-06_NNJ_JDN.pdf) explains the scope for public and private organizations.

For G1, record the operator, processor, purpose, lawful basis, classification where applicable, permitted locations, subprocessors, retention and deletion evidence for each copy. Include the browser, logs, quarantine, backups, monitoring and support access. For G3, test restore, withdrawal and response to a disclosure. Repeat the review before sharing a phone number, using imagery or changing the host. Obtain separate approval for procurement and processing.

## Proposed retention periods

These are proposed retention defaults. Records law, agency policy and legal holds take precedence under documented authority.

| Record | Proposed review/deletion trigger |
|---|---|
| Abandoned local drafts / unused upload sessions | 7 days / 24 hours respectively |
| Rejected quarantine uploads | 7 days after review unless approved evidence hold |
| Original report and evidence | review 90 days after administrative closure; retain only justified case record |
| Optional contact | delete 30 days after final follow-up/unsubscribe unless recovery or legal purpose persists |
| Operational security logs | 90 days subject to risk and investigation |
| Recovery decisions | Under Q06 and Q08 the custodian limits access to recovery staff. Keep the decision, effective time, sequence and minimum subject reference needed to [reconcile access](operations.md#reconcile-access-before-reopening). Retain denials for every eligible restore point under the approved schedule. Review replay marker expiry separately. Exclude credentials, keys, message bodies and images. |
| Approved case projection | review annually; preserve lawful nonpersonal history |
| Backups | rolling 30 days; deletion applied on restore; legal holds separately managed |

Preview which records the retention job would delete. Obtain authorization, remove affected objects and versions, purge caches, and keep a minimal deletion marker. Record export withdrawals and corrections in the manifest. Follow approved schedules for government records. Each legal hold needs an approver, a scope and an end or review date. Keep audit events minimal and remove identifying details where possible. Limit exports to the minimum approved data because downloaded copies cannot be recalled.

## How we approve and publish information

Compare the public media list with the approval list in both directions. Each public ID must occur once and map to the selected version of an approved sanitized derivative for this case. Reject missing, extra, duplicated, stale or unrelated grants. An empty public list requires an empty approval list. The draft schema checks list presence. The publisher and service must check the actual matches and current permissions before replacing any page or export. A failed replacement leaves the previous valid revision intact. A withdrawal takes precedence.

The reviewer removes names and private addresses, checks photos for faces, plates and homes, reduces location precision and verifies the organization and source stage. Require separate approval for sensitive cases. Publish only fields on the approved list.

For an emergency withdrawal, hide the record, media and exports. Invalidate caches and record a safe reason. Investigate before approving a corrected version. Coordinate any required COMPASS exception log with the responsible agency. That agency determines statutory exemptions.

Approve licenses per dataset. Citizens retain their rights unless they expressly agree otherwise. Never grant unrestricted rights to original evidence. Publish terms, a privacy notice and a takedown contact in English and Filipino.

## Device-local data and cache policy

Treat drafts, location readings, photos and recovery tokens as sensitive. Explain that others with device access may see them and that browsers can erase them. Offer online-only use on shared phones. Require separate informed consent to persist sensitive fields and the report credential.

Offer deletion of one draft or all local data. Check for abandoned drafts on the next visit after the proposed seven-day limit. Warn before removing pending evidence. Clear synchronized payloads after confirmed receipt and attachment reconciliation. Keep only a credential the resident chose to save or explain how to store it elsewhere. Local deletion cannot recall a received report.

Cache only the versioned shell and static assets. Store approved nonsensitive lookup records with freshness dates. Fetch public cases and media over the network to respect withdrawals. Never put staff or private responses, credentials, contacts or original files in service worker Cache Storage.

Browser encryption cannot guarantee protection against device access or injected scripts. Include shared phones, eviction, retention, cache deletion and image processing in the privacy impact assessment.

See the [glossary](../glossary.md) for terms and abbreviations.
