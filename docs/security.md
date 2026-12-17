# Security and abuse threat model

Check submissions, attachments and partner requests before use. Protect reporter identities and case records. Give staff access only to the records and actions their roles require.

Mayne leads the proposed security review. Kent leads backend fixes. Validate partner requests, user text, images, return links and other external inputs before use. P0 requires independent review where feasible. R14 informs upload controls.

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

We deny access by default. Every request to view or change information, including exports, media, search and lists, must check the caller's permission to access the specific record. External adapter service accounts limited to named partner, case and allowed action. MFA for staff, short sessions, rotation and immediate revocation. Use secure HttpOnly SameSite cookies for browser staff sessions and CSRF defense; if using bearer tokens, short-lived, audience-scoped and not in localStorage. API (application programming interface) spec bearer scheme is transport draft, not final IdP choice. Reporter token never a URL parameter; scoped header or secure session, digest at rest and no raw logging.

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

Pilot defaults to tune: <=3 images per initial report, <=10 MB each, <=25 megapixels decoded; use JPG/PNG only initially; reject SVG/archives, no arbitrary remote fetch. A failed photo must not discard report text. Limit anonymous intake by short-lived session and coarse risk signal; do not rely solely on IP because shared connections exist. Keep abuse signals restricted with expiry. Use bounded scanning/re-encoding worker; object storage private, signed restricted access short-lived, no public originals. Redacted derivatives served only after permission and publication check. Strip metadata and examine visual PII.

## How we respond to incidents

Identify and preserve minimal evidence; classify privacy/safety impact; disable affected credentials/adapter/public record; isolate storage; contact named operator/DPO (Data Protection Officer) immediately. DPO determines legally required notification, reporting timeline and recipients under applicable NPC rules; do not assume all incidents share one deadline. Document chronology, impact, containment, remediation and approved communications. Restore clean backup if needed, test before reopening, complete postmortem without PII. Test one tabletop incident before pilot. Emergency contacts, support hours and escalation path are pending operator approval.

## Offline and synchronization threat controls

- Local storage exposure: opt-in only, no staff session or bearer token in IndexedDB/localStorage, clear local controls, expiration, warning for shared devices. Use CSPRNG (Web Crypto) for 256-bit per-report secret and stable random operation keys; do not generate insecure fallback credentials.
- Lost-response replay: token + key + normalized request content scope; store keyed digest, compare safely, atomic commit and uniqueness; no token disclosure in receipt. Fresh anti-abuse challenge can be required before network send without changing operation identity. Rate-limit initial and replay requests; never allow receipt enumeration.
- XSS/service worker compromise: strict CSP, dependency review, no untrusted HTML, secure origin, restricted worker scope, versioned shell, safe update/rollback; do not cache authenticated or public case/media payloads. No background processing of private staff routes.
- Upload abuse: validate declared size/type and actual bytes, quarantine, per-report ownership, stable client evidence ID, bounded concurrency and quotas. We never trust client transformation, MIME, GPS (Global Positioning System), clock or digest claims. Formal original transfer requires approved policy and secure resumable sessions; default to individual bounded photo retry.
- Offline validation: server revalidates current taxonomy, authorization, size and source mapping; 4xx requires user action, 429 respects Retry-After, transient retry capped with increasing delays and random variation. Do not endlessly replay invalid or revoked requests. Explicit consent before transmission, never auto-send an unqueued draft.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DEO** (District Engineering Office); **DPO** (Data Protection Officer); **PII** (personally identifiable information); **NPC** (National Privacy Commission); **API** (application programming interface); **GPS** (Global Positioning System); **EXIF** (Exchangeable Image File Format); **CSV** (comma-separated values); **JSON** (JavaScript Object Notation); **CI** (continuous integration); **MFA** (multi-factor authentication); **CSPRNG** (cryptographically secure pseudorandom number generator); **XSS** (cross-site scripting); **CSRF** (cross-site request forgery); **SSRF** (server-side request forgery); **CSP** (Content Security Policy); **HTML** (HyperText Markup Language); **URL** (Uniform Resource Locator); **DB** (database); **ID** (identifier); **IP** (Internet Protocol); **DNS** (Domain Name System); **DoS** (denial of service); **IdP** (identity provider); **mTLS** (mutual Transport Layer Security); **MIME** (Multipurpose Internet Mail Extensions).

For explanations of these and other technical terms, see our [glossary](glossary.md).
