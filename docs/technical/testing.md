# Test strategy and release acceptance

Release tests cover reporting and response across components. They include failed connections, duplicate requests, unauthorized access, redaction, accessibility and recovery.

Use synthetic records in the repository and continuous integration. Keep real pilot records in the approved environment. The test table refers to [requirements](requirements.md) and [threats](security.md). Execution is pending an implementation.

| Test | Trace | Expected result |
|---|---|---|
| C01 valid partner link; tampered amount, unsupported dataset, unsafe from | F01/T08 | source lookup authoritative, unsupported scoped out, no redirect/fetch |
| C02 no contract, no GPS or photo | F02 | receipt and triage; no invented match |
| C03 identical idempotency key (a unique request identifier used to recognize a retry); changed body; parallel retry | F02/F03/F06 | same receipt, conflict for different body, one record |
| C04 private token vs public case ID; revoked token | F03/T01 | Show the receipt after commit without a contact. Deny reference-only, public ID, revoked token and verified contact alone. No secret in server responses, URLs, logs or exports. |
| C05 corrupt/oversize/image metadata and face fixture | F04/T04 | quarantine, bounded decode, derivative sanitized, no public original |
| C06 legitimate report with sensitive details; abusive report appeal | F05/F13 | Sensitive flags restrict access pending review. No automatic rejection or disclosure. Log the decision and allow appeal. Check that missing optional fields and matcher failure leave valid reports available to staff. |
| C07 duplicate merge/split with concurrent staff | F06 | Suggest two matching defects while keeping a different defect at the same site separate. Require human confirmation even for resident suggestions. Preserve receipts, canonical links and auditable version conflicts. Check that private or withdrawn cases never appear in suggestions and that declining a match preserves the draft. |
| C08 queued, sent, failure, confirmed delivery, delayed callback | F07/T11 | A unique route only suggests a recipient. No dispatch before approval or with stale, ambiguous or missing rules. Confirm correct state, retry and reconciliation without false acknowledgment or repeat referrals for linked reports. |
| C09 cross-office mutation, stale version, forbidden transition | F08/F14/T01/T06 | 403/404/409 as applicable, no partial event |
| C10 agency fixed, reporter unavailable, independent dispute | F09 | pending/unavailable not verified; accepted dispute reopens |
| C11 admin closure no defect, referral, duplicate | F09 | no false fixed metrics |
| C12 policy overdue during active progress | F10 | overdue status stays separate from workflow state; missing threshold unknown |
| C13 raw PII sentinel across public API/CSV/HTML/media/logs | F10/F11/F13/T02 | zero raw PII, export withdrawal and cache purge |
| C14 contract-to-project mapping ambiguity and source version change | F01/F11 | preserve source, no silent remap |
| C15 missing/invalid/boundary/coastal/linear coordinates | F12 | versioned candidate or unknown, not accusation |
| C16 unauthorized observer independence and conflicting location | F16 | insufficient/discrepant, no official overwrite |
| C17 opt-in/unsubscribe | F17 | Test SMS and email with a fake sender. No alert before verified opt-in or after withdrawal, expiry or unsubscribe, including queued retries. No links, report details or credentials. Delivery cannot affect case status. |
| C18 photo similarity true and false candidates | F20 | Review true and false matches and report precision and recall. Repeated copies of one image do not establish independent corroboration. |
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

## Receipt and unmatched intake fixtures

Run the [database checks](database.md#local-checks) first for the storage portion. Exercise HTTP responses, permissions, concurrent clients and device behavior separately.

Use an isolated local database, disabled dispatch and the [prototype categories](implementation.md). Generate fresh credentials in memory for each scenario. Never put the credentials in fixtures or captured output. The following two fictional requests must compare equal under the [retry rule](offline-protocol.md#when-two-submissions-match).

```json
{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","portal":"example-portal"},"observed_at":"2026-12-20T08:00:00+08:00"}
```

```json
{
  "observed_at": "2026-12-20T08:00:00+08:00",
  "source_reference": {"portal":"example-portal","project":"00042","dataset":"dpwh"},
  "description": "Loose railing",
  "category": "defect"
}
```

Start each row independently after the first request commits with 201 and its reply is dropped, except where the row specifies an empty database. Count all reports after the action. Use the original token and key unless stated. Set `Intake-Mode` to `submit` for first attempts and `recover` for uncertain retries.

| Check | Action | Expected result | Reports |
|---|---|---|---|
| **C03, C28** | Retry with the second body after triage advances | 200, same ID, original time and initial triage state. Private status shows current triage. | 1 |
| **C03** | From empty, submit both requests concurrently | One 201 and one 200, identical receipt | 1 |
| **C03, C28** | Separately change the key, add a space inside the description, remove the portal, or replace the timestamp with `2026-12-20T00:00:00Z` | 409 for each independent change, no receipt | 1 |
| **C03** | From empty, repeat the project member within the source object | 400 before saving | 0 |
| **C28, C41** | Retire the category, make lookup unavailable or pause intake, then replay | 200 in each case with original receipt | 1 |
| **C28, C41** | Try recovery against an empty database or after marker expiry | 409 with `recovery_unresolved`. No automatic resubmission. | 0 |
| **C41** | Simulate an unavailable replay ledger after a commit | 503. Keep the original operation and stop sending until reconciliation. | 1 |
| **C41** | Pause intake and attempt a new submission with fresh credentials | 503, keep unsent input available | 1 |
| **C04, C28** | Revoke or expire the original credential, then replay | 410, no replacement | 1 |
| **C04, C28** | Read the private receipt with a different token | 404, no report details | 1 |
| **C28** | Simulate an independent resident posting the same key and body with a new token while intake is open | 201, distinct receipt with no information about the original | 2 |

For C04, C25, C26 and C28, repeat the lost reply in the same tab and after restarting with a consented queue. Expect 200 and one record. Close a shared tab without storage and return with only the code. Expect recovery guidance, no automatic request, one existing record and no local private data. A saved draft without queue consent must stay unsent. With secure randomness disabled from the start, check that the text remains editable and neither queueing nor transmission occurs.

For C02, C14, C30 and C32, start empty with lookup unavailable. Submit the first fixture and then a second fictional report with a new token and key using only `category` = `defect`, `description` = `Loose railing` and `site_context` = `east railing by the footbridge`. Expect two 201 responses, two private receipts and no automatic match or dispatch. Read both reports back before and after a source revision. Preserve the portal, dataset, leading zeros and site text. Verify that public output and logs omit the raw input.

## Additional scenarios for existing checks

| Check | Scenario and expected result |
|---|---|
| C02, C04 | Reject blank descriptions and references. Apply the same receipt length limit to every operation. A correction preserves the original submission. |
| C06, C07 | Reject requests for information, referrals and rejections without a safe message. The resident sees only the reviewed explanation. |
| C08, C09, C23 | Read an assigned referral with instructions and history. Verify that the office cannot read raw report IDs or reviewer notes. Reassign it and repeat the read with the former office credentials. Expect denial. |
| C10, C11, C39 | Accept a private confirmation. Keep independent review pending. Reject closure without a decision or a duplicate without a retained case. After reopening, keep prior verification in history only. Repeat against public, resident and staff responses. |
| C13, C40 | Verify both file hashes and row counts. Withdraw a case between downloads and require a new matching edition. Check the files and media again after restore. |
| C43 | Record a reply, then a relay. Reject a cross-case or earlier relay. Preserve both times, the recording time and the case state. |

- **C06** — Submit legitimate reports from a shared network and a burst of repeated claims. Check proportionate limits, an accessible fallback, private review and appeal. A missing GPS tag alone cannot cause rejection.
- **C08** — Repeat the exchange with an authorized manual route and a file import. A repeated acknowledgment must not create a second event. With permission withdrawn, block dispatch and keep the last supported status.
- **F18 / B21** — With a fictional authorized partner, replay an observation twice and check one record and one delivery outcome. Withdraw permission and check that further imports stop.
- **F19 / B21** — Simulate a missing approval, a frequency limit and a small group. Suppress unauthorized notices and identifying counts. A timeout must never count as delivery.
- **F22 / B24** — For the optional [imagery experiment](experiments.md#satellite-imagery-and-road-stations), include obscured scenes, an unchanged comparison area and a site smaller than the available resolution. Confirm that no result updates a case automatically.

## Release checks

Use invented copies of the [source edge cases](source-checks.md). The required set covers C01 through C15 and C20 through C44. C16 through C19 follow their optional features unless mentors promote them. Record the expected result, actual result, build, evidence link and owner for each failed check. Separate local results, partner tests and real deliveries.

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

### Evidence beyond the numbered scenarios

| Requirement | Procedure | Evidence |
|---|---|---|
| **F18, F19, F22** | [Partner and imagery scenarios](#additional-scenarios-for-existing-checks) | Separate conditional results for each feature |
| **N09, N10** | [Device and build comparison](#short-framework-prototype-comparison-and-performance-checks) | Build sizes, lab timings and field sample status |
| **N04** | C21 before intake, then operator monitoring | Record recovery during simulated outages. Report availability only after an agreed monthly observation period, with exclusions documented. |

## Test coverage and continuous integration

Run the [offline contract checks](api.md#try-the-contract) when modifying schemas or fictional exchanges. Keep runtime and partner results separate.

- Unit tests cover transitions, labels, policy, permissions and distance calculations.
- Integration tests run PostgreSQL and PostGIS migrations, event and outbox writes, quarantine, duplicate requests and partner stubs.
- Browser tests follow the resident, reviewer, district staff, independent reviewer and public reader.
- Security checks cover dependencies, secrets, permissions, uploads, injection, server-side request forgery and privacy regressions.
- Pair automated accessibility checks such as axe with keyboard, screen reader and phone tests.
- Compare the implementation with the draft OpenAPI, sample JSON, partner mappings and pinned OC4IDS package.
- Use realistic fictional records and concurrent pilot users for load tests. Record median and 95th percentile latency, errors and queue delays.
- Restore backups in isolation. Reapply and check the redaction ledger before opening access.

Require lint, type, test and migration checks on protected branches. @Zyxavy and @STR4T-coder review each other's changes and check that no secrets enter the repository. Deploy to staging, run smoke tests and verify the rollback plan. Real pilot authorization is separate from code release.

Record the date, commit, environment, expected and actual results, evidence and defect owner. Release when P0 tests pass and all critical or high privacy and security risks are resolved. The authorized operator accepts any remaining risk. Assess WCAG, security and OC4IDS conformance before making those claims.

## Frontend walkthrough

Use the [fictional examples](../../specs/examples/contract-examples.json) for individual responses. They illustrate separate schemas. For a connected walkthrough, keep one consistent set of report references, case versions, file identifiers and event times. Use local fixtures and disable all external delivery.

@STR4T-coder checks the [resident and public screens](ux.md). @Zyxavy checks the simulated responses and record counts. Both fellows repeat the [staff tasks](staff-screens.md) with separate test roles. Record the build, device, language, network, task, expected result, observed result and evidence. Mark each step as simulated, integrated or untested.

| Task | What to check | Coverage |
|---|---|---|
| Report a loose railing at the east footbridge entrance. | Start without a reference, then repeat with a stale project link. Preserve the typed site when lookup fails. Reject blank text. Complete the form without a map, account or photo. | C01, C02, C14, C30 |
| Save the draft offline and restart. | Reconnect before authorizing a send. Expect no submission. Then authorize the queue and reopen it without background sync. Repeat with storage denied and with an older draft format. | C25, C26, C27 |
| Drop the reply after the first write. | Choose "Check for receipt". Expect the original reference and time. Repeat while new intake is paused. Test a missing replay record separately. Expect no second report. | C03, C28, C41 |
| Use a shared phone. | Close the tab before the response without saving. The recovery code alone cannot open the report. Try the wrong code. Clear the session and use Back. Check the page, local storage and cache for private content. | C04, C26 |
| Interrupt one photo and reject another. | Confirm the text receipt stays visible. Check the file status before retry. No rejected file appears in a public preview. | C05, C29 |
| Add a second railing report and a broken step. | Preserve three receipts. A reviewer groups only the railing reports. Repeat a save from a stale tab. Reassign the case and check the former office loses access. | C07, C09, C23, C39 |
| Simulate a referral timeout and late receipt. | Separate the memorandum, destination proof and acknowledgment. Record a reply and relay at different times. No duplicate dispatch, repair claim or unsupported deadline appears. | C08, C12, C37, C38, C42 through C44 |
| Record a repair and dispute it. | A resident confirmation leaves the independent check pending. Accept a dispute through an independent reviewer. Check that the previous decision stays in history. Repeat with a duplicate closure and a retained target. | C10, C11, C39 |
| Publish only the reviewed railing case and then withdraw it. | Check the public preview, media, individual case, list and both downloads. The broken step and raw submissions stay private. Verify the replacement manifest. Repeat after an isolated restore during integration testing. | C13, C40 |

### Access and language checks

For C20, repeat the reporting, tracking and decision tasks with a keyboard alone, then with a screen reader. Record where focus lands after an error, Back, a dialog and a successful save. Check that Escape cancels a dialog and returns focus. A retry notice should announce once. Verify the screen reader never announces a hidden code.

Repeat at 360 pixels and at 200% zoom. Check long references, the on-screen keyboard, contrast, reduced motion, focus visibility and touch targets. Switch between English and Filipino halfway through a draft. Preserve entered values, focus and the current step. Ask each participant to explain who received the report and who checked the repair. Record misunderstandings separately from task failures.

## Short framework prototype comparison and performance checks

Compare production builds of React and SvelteKit with TypeScript. Build the same lookup, short form, photo preview, optional draft and queued retry. Simulate a denied location request without collecting coordinates. Use identical fixtures, images, browsers and network settings. Record versions and development time.

Prefer an Android phone with 2 GB of memory. Record its model, operating system and browser. Repeat cold and warm runs on constrained 4G, slow 3G and offline. Measure compressed HTML, CSS, JavaScript and font bytes on the initial route. Exclude optional map tiles and user evidence. Report JavaScript bytes separately. Measure time to a usable form, interaction latency, memory where available, task completion and recovery.

Report lab medians and ranges against N09 and N10. Estimate a field 75th percentile only with a meaningful privacy-safe sample. Compare team experience, partner component reuse, hosting and maintenance. Record results in [decision 011](../adr/README.md). For B25, require both candidates to pass the client steps of C25 through C29 against the same simulated API. Record each observed result and label simulated receipt, reconciliation and sanitization responses. If the time limit or missing device prevents a measurement, record the gap and keep the choice provisional.

For B17, repeat C25 through C29 on the selected implementation with real local storage, database and evidence processing after B26 through B28. Only these integrated runs can satisfy those release checks. Record the N09 build measurements and N10 lab results separately from field evidence.

Test rate limits and backoff, interrupted uploads, denied location, use without installation, stale lookup records, foreground-only retries, logout, caches and actual browser storage limits. Use Pytest for the backend, Vitest for the frontend and Playwright for browser flows. Test manually on real devices before the pilot.

See the [glossary](../glossary.md) for terms and abbreviations.
