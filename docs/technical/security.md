# Security and abuse threat model

Check submissions, attachments and partner requests before use. Protect reporter identities and case records. Give staff access only to the records and actions their roles require.

@STR4T-coder leads the proposed security review. @Zyxavy leads backend fixes. Validate partner requests, user text, images, return links and other external inputs before use. P0 requires independent review where feasible. R14 informs upload controls.

## Who can access and change information

| Action | Anonymous | Reporter token | Reviewer/CFMC | Assigned DEO | Independent verifier | Admin |
|---|---|---|---|---|---|---|
| View public cases | yes | yes | yes | yes | yes | yes |
| Create report / uploads restricted to the authorized report | limited | own session | assisted intake | assisted if allowed | limited | no implicit bypass |
| Read private receipt / add follow-up | no | own report | scoped | only assigned case minimum | evidence the person is authorized to access | break-glass logged only |
| Triage, merge, assign | no | no | scoped | no | no | no implicit grant |
| Record agency response | no | no | only if acting authorized agency | assigned cases | no | no implicit grant |
| Assess independent confirmation | no | submit evidence only | if independent role | no for own office | scoped, independent | no implicit grant |
| Publish/withdraw | no | no | approved publisher role | propose only | propose only | emergency withdrawal if authorized |
| Manage memberships | no | no | no | no | no | explicit approval, MFA |

Deny access by default. Check the caller's permission for each record, including lists, search results, media and exports. Limit partner accounts to the named partner, case and action.

Require multifactor authentication, short staff sessions, credential rotation and immediate revocation. Set Secure, HttpOnly and SameSite on staff cookies and protect requests against cross-site forgery. If the operator chooses bearer tokens, restrict their lifetime and audience. Keep them out of local storage. The draft API leaves the identity provider open.

Send the reporter token through a scoped header or secure session. Store its digest. Keep the raw token out of URLs and logs.

### Reporter credential lifecycle

The resident generates one secret per report. The operator manages the server keys used to look up that secret. Rotating a server key must preserve an authorized receipt. Revoking a resident's credential must end access.

1. On first commit, store the active `digest_key_version` with the keyed digest in both access and replay records. Use a maintained cryptographic library. Keep key material in the operator's secret manager. The client never selects the key version.
2. For routine rotation, let every reader check both versions before switching writers. Serialize the switch with intake so no writer can commit under the former version after the switch. Recheck the scope under the active policy before inserting. Keep existing digests under their original versions. A retry must find the same report across the switch.
3. Check every version still needed for credentials or retirement markers. A missing key, conflicting match or uncertain version list blocks affected access and writes. Return `503 replay_unavailable` for intake or recovery. If the service cannot isolate the affected requests, pause all intake and recovery.
4. On revocation, deny private reads, uploads and follow-ups. Record the decision outside the restore cycle. A known revoked scope returns 410 on replay. If a server key is suspect, the operator suspends affected access and writes, investigates exposure and approves a recovery decision before reopening. Never issue a replacement based on contact information alone.
5. Retire a lookup key only after the custodian accounts for every dependent credential, marker and eligible backup. Exclude backups that cannot be reconciled. Keep the [restore rules](operations.md#reconcile-access-before-reopening) in force after key retirement.

The operator and privacy officer must approve retention and recovery under Q06 and Q08. The [rotation exercises](testing.md#phase-675-acceptance-checks) use fictional records.

## Security risks and safeguards

| ID / threat | Control | Verification |
|---|---|---|
| T01 cross-office object access | server scope, DB constraints and projection | two-office tests that check prohibited actions are denied on every endpoint |
| T02 retaliation / doxxing | anonymous path, private originals, redaction, no public exact reporter GPS | privacy fixture scan across HTML/JSON/CSV/media/logs |
| T03 spam or coordinated fake reports | limits on session scope, risk-based challenge, category/location duplicates, human screening and prioritization | load/spam simulation; accessibility fallback; no unreviewed claims |
| T04 malicious file | extension/type/magic checks, decode resource cap, size/count quota, quarantine, random name, convert to a newly encoded image, scanner if feasible | tests for files with multiple valid formats, oversized and corrupt files, and EXIF handling |
| T05 spoofed GPS / reused evidence | provenance, reviewer assessment, no automatic findings | contradictory fixture and threshold test |
| T06 unauthorized status mutation | role/assignment, expected version, signed partner event, immutable safe event record | stale write, replay and unauthorized transition tests |
| T07 injection, XSS, CSV formulas | parameterized queries, text escaping, CSP, no HTML from reports; spreadsheet-safe exports | request content tests, formula leading chars (=,+,-,@, tabs) neutralized |
| T08 SSRF/open redirect | allowlisted adapter hosts, no fetching `from` or user URLs, block private IP targets and redirect chains | malicious URL and DNS tests |
| T09 credential compromise | MFA, least privilege (only the access needed for a task), secrets vault, rotation, rate limits, no secrets in logs | scan and revocation drill |
| T10 data loss / corrupted history | transactions, encrypted backups, backup restore drills, audited corrections | simulated restore and consistency checks |
| T11 compromised partner / replay | signed request content or mTLS, timestamp window, unique source ID, explicit mapping | old/replayed/unknown events rejected |
| T12 supply-chain and infrastructure | lockfiles, CI dependency scan, protected branch, review, patch cadence | CI gate, vulnerability triage |
| T13 harmful public accusation | moderated neutral descriptions, right to respond and appeal, separate verification | reviewer scenarios; no auto-publication |
| T14 costs/DoS | rate and request content limits, quotas, backpressure, alert on resource use | load and queue failure test |

Start with up to three JPEG or PNG files per report. Limit each to 10 MB and 25 megapixels after decoding. Review these pilot limits after testing. Reject SVG files, archives and arbitrary remote downloads. Keep the report text if any photo fails.

Use short-lived sessions and coarse risk signals to limit anonymous intake. People share connections, so an IP address alone cannot establish abuse. Restrict access to risk signals and set an expiry.

Limit worker resources during scanning and re-encoding. Keep objects private and issue short-lived signed access only to authorized callers. Strip metadata and inspect visible identifiers. Serve a redacted copy only after checking permission and publication status.

## Abuse prevention without mandatory identification

Rate-limit submissions, uploads, recovery attempts and verification codes separately. Combine short-lived signals such as bursts, repeated content and failed attempts. If abuse persists, consider a privacy-reviewed challenge with an accessible alternative. Preserve drafts and authorized retries. Avoid persistent device fingerprints and permanent network blocklists.

Scan uploads in isolation before staff access. Treat repeated photos, unusual coordinates and implausible timing as review leads. Check whether accounts share the same underlying source before counting corroboration. Missing metadata, shared networks and report volume alone cannot justify rejection or establish truth. Keep suspected abuse private, log the decision and support appeals through the receipt. See the [triage rules](case-rules.md#automated-triage).

## How we respond to incidents

1. Preserve the minimum evidence needed to assess harm. Classify privacy and safety risks. Disable affected credentials or adapters, withdraw exposed records and isolate storage.
2. Contact the operator and Data Protection Officer immediately. The officer determines whom to notify and which deadlines apply under National Privacy Commission rules.
3. Record the timeline, impact, containment, fixes and approved communications. Restore a clean backup if necessary. Test before reopening and omit personal data from the incident review.

Simulate one incident before the pilot. The operator must confirm emergency contacts, support hours and escalation steps.

## Offline and synchronization threat controls

- Warn about shared phones and ask before storing data. Offer deletion and expiry. Keep staff sessions and staff bearer tokens out of IndexedDB and local storage. Require explicit consent to persist a reporter secret with a queued operation or to retain it for tracking after synchronization. Keep shared-phone submissions in memory. Use Web Crypto for the 256-bit report secret and random operation keys. Never fall back to weak credentials.
- Bind each retry to the token, operation key and [versioned input comparison](offline-protocol.md#when-two-submissions-match). Compare keyed digests safely and enforce uniqueness at commit. Keep tokens out of receipts. Rate-limit intake and recovery to prevent receipt enumeration. A new challenge must preserve the operation identity.
- Restrict scripts with a content security policy. Review dependencies and reject untrusted HTML. Use a secure origin, narrow worker scope and a versioned shell. Test updates and rollback. Exclude authenticated responses, public cases and media from caches. Keep staff routes out of background jobs.
- Check ownership, stable evidence ID, quotas, declared type, size and actual bytes. Quarantine files and limit concurrent work. Verify client claims about processing, type, location, time and digest. Retry one photo at a time. Require an approved policy and secure resumable sessions for formal originals.
- Send only after explicit consent. Recheck categories, permission, size and source mapping on the server. Respect `Retry-After` for 429. Require user action for other client errors. Cap retries for transient failures and vary the increasing delays. Stop on invalid or revoked requests.

See the [glossary](../glossary.md) for terms and abbreviations.
