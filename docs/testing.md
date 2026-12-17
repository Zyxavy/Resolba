# Test strategy and release acceptance

Release tests cover reporting and response across components. They include failed connections, duplicate requests, unauthorized access, redaction, accessibility and recovery.

Use synthetic records in the repository and continuous integration. Keep real pilot records in the approved environment. The test table refers to [requirements](requirements.md) and [threats](security.md). Execution is pending an implementation.

| Test | Trace | Expected result |
|---|---|---|
| C01 valid partner link; tampered amount, unsupported dataset, unsafe from | F01/T08 | source lookup authoritative, unsupported scoped out, no redirect/fetch |
| C02 no contract, no GPS or photo | F02 | receipt and triage; no invented match |
| C03 identical idempotency key (a unique request identifier used to recognize a retry); changed body; parallel retry | F02/F06 | same receipt, conflict for different body, one record |
| C04 private token vs public case ID; revoked token | F03/T01 | scoped only, no secret in logs or public JSON |
| C05 corrupt/oversize/image metadata and face fixture | F04/T04 | quarantine, bounded decode, derivative sanitized, no public original |
| C06 legitimate report with sensitive details; abusive report appeal | F05/F13 | private triage, safe summary or restriction with audit reason |
| C07 duplicate merge/split with concurrent staff | F06 | canonical links, no lost receipts, auditable version conflict |
| C08 queued, sent, failure, confirmed delivery, delayed callback | F07/T11 | correct state, retry/reconcile, no false acknowledgment |
| C09 cross-office mutation, stale version, forbidden transition | F08/F14/T01/T06 | 403/404/409 as applicable, no partial event |
| C10 agency fixed, reporter unavailable, independent dispute | F09 | pending/unavailable not verified; accepted dispute reopens |
| C11 admin closure no defect, referral, duplicate | F09 | no false fixed metrics |
| C12 policy overdue during active progress | F10 | overdue status stays separate from workflow state; missing threshold unknown |
| C13 raw PII sentinel across public API/CSV/HTML/media/logs | F10/F11/F13/T02 | zero raw PII, export withdrawal and cache purge |
| C14 contract-to-project mapping ambiguity and source version change | F01/F11 | preserve source, no silent remap |
| C15 missing/invalid/boundary/coastal/linear coordinates | F12 | versioned candidate or unknown, not accusation |
| C16 unauthorized observer independence and conflicting location | F16 | insufficient/discrepant, no official overwrite |
| C17 opt-in/unsubscribe | F17 | no unwanted notifications; unsubscribe works |
| C18 photo similarity true and false candidates | F20 | review queue, report calibrated precision/recall |
| C19 MCP prompt injection and private field request | F21 | public read-only data, no actions or leakage |
| C20 keyboard/screen reader/zoom/slow network | N01/N02 | core tasks accessible with no compulsory map |
| C21 pilot load and worker outage | N03/N04 | measured latency, queue recovery and no false status |
| C22 backup restore and deletion replay | N05/F13 | recovery within proposed target; withdrawn records not republished |
| C23 expired membership and key rotation | N06/F14 | revoked access immediate |
| C24 source vs receipt time; version mismatch | N07/N08 | UTC and local display correct, unknown version rejected safely |
| C25 offline draft, explicit queue, restart and reconnect | F23 | draft retained where storage available, no unconsented send, one durable receipt |
| C26 storage quota/eviction and shared-device clear | F23/N06 | honest warning, no false receipt, sensitive local data removed on request |
| C27 worker update with unsent draft; no Background Sync | F23/N08 | manual retry or retry while the app is open works, schema migrated or safe recovery; private caches empty |
| C28 dropped response after commit, concurrent retries, changed body and token | F03/F23 | same scoped receipt; 409 mismatch; other token cannot retrieve existing receipt; no token leakage |
| C29 failed/partial image, restart, duplicate attachment and sanitized derivative | F04/F24 | text retained, same attachment ID reconciled, provenance preserved, no unapproved publication |
| C30 House portal blocked during direct intake | F02/F05 | Reporter receives a receipt after the report is saved. The reviewer can continue triage without a match. |
| C31 House proposal and BetterGov budget entry share a title and numeric key but differ in location | F05/F06 | The reviewer sees separate sources and a location discrepancy. Resolba assigns no contract or office automatically. |
| C32 Synthetic search matches a road name, a municipality and a barangay in another province | F02/F05 | Reviewers can distinguish the stated sites. The search term alone selects no proposal. |
| C33 Several PDFs on one synthetic proposal share a filename prefix | F05/F06 | Reviewers see each file under one proposal. The prefix creates no contract link. |
| C34 A synthetic proposal has conflicting station ranges, blank endpoints and photos taken before the planned start | F05 | Reviewers see both ranges. Photo positions supply neither endpoints nor proof of progress. The segment stays pending review. |
| C35 A synthetic proposal ID appears on a listing and an attachment with different end stations and amounts | F05/F06 | The reviewer sees both scopes and their sources. Resolba neither adds the amounts nor marks either as a confirmed revision or award. |

## Leyte release checks

Use the [three-report rehearsal](../specs/leyte/README.md) and invented copies of the [source edge cases](data-sources.md). The required set covers C01 through C15 and C20 through C44. C16 through C19 follow their optional features unless mentors promote them. Record the expected result, actual result, build, evidence link and owner for each failed check. Separate local results, partner tests and real deliveries.

| Test | Trace | Pass condition |
|---|---|---|
| C36. Quarterly procurement file contains two identical headers and a literal `NULL` award. | F01, F11 | Preserve both columns, leading zeros and the lot. No award appears. A warning page cannot replace the previous data. |
| C37. Anonymous referral needs contact details or an existing ticket turns up. | F02, F07, F14 | Hold the referral or reconcile it privately. Show the next option. Create no additional official ticket and disclose no identity. |
| C38. Desk replies after a timeout and repeats an event. | F07, F08 | Reconcile with the desk once. Preserve delivery and acknowledgment as separate facts. An unknown sender cannot update the case. |
| C39. Three reports concern two defects on one asset. | F06, F09, F10 | Keep three private receipts. Publish only the reviewed railing case. Reopen a disputed fix without exposing the other defect. |
| C40. Restore an old snapshot after a withdrawal. | F11, F13, N05 | Check the current public page, JSON, CSV and media before reopening reads. Old workers cannot recreate the withdrawn version. |
| C41. Intake pauses with an uncertain queued report. | F03, F15, F23 | Refuse new work with an explanation. Let a valid retry recover an existing receipt. Keep unsent text available for a safe user decision. |
| C42. An officer sends a Request for Action without proof of delivery to the destination office. | F07, F08 | Keep the desk entry and memorandum separately. Require proof for the destination and explicit acceptance before acknowledgment. |
| C43. A document inquiry gets an answer or a defect gets a progress note. | F08, F09 | Separate reply and relay times. Neither message constitutes a repair. Withhold unapproved public text. |
| C44. An 8888 reference or a transaction class arrives without an approved clock policy. | F07, F10 | Reconcile the prior ticket. Do not start a new timer or compute an official overdue flag using the Resolba receipt. |

## Test layers and continuous integration (CI)

Unit: pure workflow, labels, policy, permissions, distance helpers. Integration: PostgreSQL/PostGIS real migrations, transactional event/outbox, object storage quarantine, duplicate requests and adapter contract stubs. End-to-end: citizen, reviewer, DEO (District Engineering Office), independent reviewer and public flows in browser. Security: dependency/secret scan, auth matrix, upload, injection, SSRF, privacy regression. Accessibility: automated axe or equivalent plus manual keyboard, screen reader and mobile tests. Contract: validate draft OpenAPI against implementation, fixture JSON, partner mapping and pinned OC4IDS (Open Contracting for Infrastructure Data Standard) package. Load: synthetic representative records and concurrent pilot users; capture p50/p95, error and queue lag. Recovery: restore to isolated environment, verify redaction ledger before opening access.

Require lint, type, test and migration checks on protected branches. Kent and Mayne review each other's changes and check that no secrets enter the repository. Deploy to staging, run smoke tests and verify the rollback plan. Real pilot authorization is separate from code release.

Record the date, commit, environment, expected and actual results, evidence and defect owner. Release when P0 tests pass and all critical or high privacy and security risks are resolved. The authorized operator accepts any remaining risk. Assess WCAG, security and OC4IDS conformance before making those claims.

## Short framework prototype comparison and performance checks

We will build equivalent reporting prototypes using production builds in React/TypeScript and SvelteKit/TypeScript: source lookup, short form, photo preview, optional GPS (Global Positioning System), opt-in local draft and queued retry. Same API (application programming interface) fixture, images, browser and network settings; record versions and development effort. Prefer a representative 2 GB RAM Android phone; record model/OS/browser and test at least cold/warm runs on constrained 4G and slow 3G plus disconnected mode. Measure compressed initial route bytes (HTML/CSS/JS/fonts, excluding user evidence and optional tiles), JS subset, usable form time, interaction latency, memory where tooling supports it, task completion and recovery. Report median/range from repeated lab runs, not field p75 claims. Target N09 and N10; gather privacy-safe field p75 only with meaningful sample. Compare team familiarity, partner component reuse, SSR hosting and maintainability. We will record our decision and measured results in ADR (architecture decision record) 011; framework choice must not compromise C25–C29. Test HTTP 429/backoff, interrupted uploads, GPS denial, no installation, stale lookup, foreground-only sync, logout and cache inspection; test real browser storage limits, not only emulated offline. Pytest backend, Vitest frontend, Playwright browser tests; real device manual QA before pilot.

## Abbreviations used in this document

**DEO** (District Engineering Office); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **MCP** (Model Context Protocol); **PII** (personally identifiable information); **API** (application programming interface); **ADR** (architecture decision record); **SSR** (server-side rendering); **GPS** (Global Positioning System); **WCAG** (Web Content Accessibility Guidelines); **CSV** (comma-separated values); **JSON** (JavaScript Object Notation); **CI** (continuous integration); **SSRF** (server-side request forgery); **HTTP** (Hypertext Transfer Protocol); **JS** (JavaScript); **HTML** (HyperText Markup Language); **CSS** (Cascading Style Sheets); **RAM** (random-access memory); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
