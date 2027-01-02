# Phase 6.9 implementation readiness

1 January 2027. Review of `main` at `ca377ef`, after [pull request 1](https://github.com/Zyxavy/Resolba/pull/1). This review covers the Svelte prototype, [OpenAPI draft 0.6.0](../../specs/openapi.yaml) and the [SQL baseline](../../specs/schema.sql). It proposes the first local implementation sequence. The team has no new partner permissions.

## What the merge established

| Work | Evidence in the checkout | Evidence still needed |
|---|---|---|
| B01, B02 | The [partner questions](../for-humans/overview/stakeholders.md) and [privacy assessment](../for-humans/planning/privacy-impact-assessment.md) name unresolved decisions. | Confirm the receiving office, controller, retention and pilot terms. G1 stays open. |
| B03 | [GitHub Actions](../../.github/workflows/frontend-ci.yml) runs the specification checks and the frontend suite. | Repeat backend setup on a clean checkout, test migration failures and verify the remaining [B03 controls](testing.md#checks-for-b03). |
| B04, B25, B26 | Chromium runs the form, consent, IndexedDB, offline reload and cleanup against simulated replies. See the [merged results](../for-humans/planning/b25-test-record.md#merged-prototype). | Test a physical phone, keyboard, screen reader, zoom and comprehension. Repeat storage and upgrade tests with the service. |
| B05, B06, B07, B27 | The client sends the receipt headers. A mock handles interrupted requests. | Store the submitted reference and receipt, test two database connections and recover through the actual local API. |
| B08 through B15, B28 | The prototype exercises selected upload, staff, dispute, publication and download paths with fictional data. | Verify real permissions, quarantine, worker recovery, routing, geographic checks and approved exports. No production exchange exists. |

Use separate evidence labels. "Implemented" identifies the component in the checkout. "Simulated" names the dependency a test replaced. "Integrated" requires a running client, service and database for that path. "Field-tested" requires an authorized participant record. "Released" requires deployment evidence and the applicable [release gates](requirements.md#release-gates). One screen can have several labels.

## Client and contract audit

The [HTTP client](../../frontend/src/lib/api-client.ts) has methods for 12 of 39 operations. The other 27 include staff actions, partner events and public media. A method count measures interface coverage only. This comparison used the [client types](../../frontend/src/lib/types.ts), component logic and [browser fixtures](../../frontend/e2e/http.spec.ts). The failure cases below are review findings and proposed tests. No live endpoint took part.

| Draft operations | What matches | Difference or next check |
|---|---|---|
| `resolveReference` | The client sends dataset and project. A resident can describe a site without a lookup. | [Partner parsing](../../frontend/src/lib/partner-link.ts) trims the project and truncates the portal. The [form](../../frontend/src/components/ReportView.svelte) trims the edition. Preserve a displayed edition exactly. Reject or explain invalid references before freezing them. Test leading zeros, 201 project characters, a 101-character portal and an unavailable lookup under C01, C02 and C14. |
| `submitReport` | The form sends category, description and at least one site or reference. The request carries the token, operation key and mode. The [receipt checks](../../frontend/src/lib/intake-state.ts) require a 22-character reference, initial state and timestamp. | Compare the same body before defaults. Reject duplicate JSON names before converting to a typed object. Test Unicode length near the limits because the form counts UTF-16 code units. Require a no-store response and the original receipt on replay. C02, C03, C28. |
| `getPrivateReportStatus` | The token travels in a header. The screen uses the dated repair claim to offer a response. | The generic JSON reader casts successful bodies to a TypeScript type. Test a missing timeline, a mismatched receipt, progress without verification and an incomplete claim pair. Keep the previous private details hidden after failed access. C04, C10. |
| `addFollowUp` | A confirmation or dispute carries the claim reference. The simulator remembers an operation key. | [TrackView](../../frontend/src/components/TrackView.svelte) generates a fresh key on each send and clears the text on any successful response. See the two cases below. C10, C39. |
| `reserveUpload`, `getUpload`, `transferEvidence`, `completeUpload` | [Photo handling](../../frontend/src/lib/evidence.ts) checks the file identity, byte count and terminal state before cleanup. It checks a digest when present. | The client path guard accepts a broader alphabet and length than the required UUID format. Validate UUIDs on the server. Test interrupted completion, wrong receipt, session expiry and repeated bytes with a real quarantine store. C05, C29. |
| `listPublicCases`, `getPublicCase` | The client supports cursors, limits and public identifiers. | The [simulator](../../frontend/src/lib/simulator.ts) returns a null next cursor. Test a second page, withdrawal between pages and removed media before claiming complete public reads. C13, C40. |
| `getExportManifest`, `getCaseExport` | The [export check](../../frontend/src/lib/exports.ts) compares the dataset version, digest, row count and CSV header. | Request JSON and CSV across a withdrawal. Reject mixed editions and inspect approved text for private content even when the digest matches. C13, C40. |
| Remaining operations | [App.svelte](../../frontend/src/App.svelte) loads a separate fictional staff service. Setting an API address changes the resident client. | Verify office scope, revocation, stale versions, selected observations and approval on the server. A simulated role switch supplies no staff authentication. Keep partner traffic off. C08 through C13, C23, C39. |

### Findings to resolve before relying on the affected paths

1. **A retry can create a second observation.** Save a fictional correction, interrupt the reply and press send again. A fresh key can identify a new action. @STR4T-coder should retain the key and unchanged input for the uncertain action. @Zyxavy should replay the original result within the same authorized scope. Expect one observation. An intentional new correction gets a new key.
2. **A malformed reply can erase the editor.** Return HTTP 200 with an empty object. Keep the text and show uncertainty until a valid `follow_up_id` and `pending_review` arrive. Test a wrong state and an invalid UUID. This work belongs before enabling follow-ups. The first receipt exercise needs neither follow-ups nor photos.
3. **An ambiguous error can change retry permission.** The HTTP reader checks three string types. The draft also rejects blank messages, blank request IDs and extra fields on 503 and 429. Test a submit that receives `intake_paused` with a blank request ID. Keep the outcome uncertain on malformed responses. Require a usable delay for throttling. Both fellows should verify this before accepting B07 under C41.
4. **A configured address can leave the local environment.** The client accepts explicit HTTPS origins. For B03 use an isolated test environment with only the local service reachable. Check the actual request destination and fail the exercise on an external attempt. A fixture counter alone cannot prove isolation.

### Receipt acceptance record

Use the [paired requests](testing.md#receipt-and-unmatched-intake-fixtures) and [processing order](offline-protocol.md#processing-order). Generate fictional credentials in memory. Record status, counts and whether the receipt fields match. Exclude secrets, private URLs, bodies and raw traces.

| Experiment | Required result |
|---|---|
| C02, C28. Submit a site-only defect and interrupt the reply after commit. | The service commits one report, its access record and replay identity together. The original response is 201. Zero outbound messages. |
| C03. Race the paired requests against an empty database. Repeat with a second fictional resident using a different token. | The race returns one 201 and one 200 with the same receipt. The second resident gets a distinct receipt even with identical text and key. |
| C28, C41. Recover with equivalent JSON after triage advances and intake pauses. | Return 200 with the original reference, time and initial state. Private status shows current progress. One report remains. |
| C03, C04. Change the operation key or a string in the same scope. Try another token on private status. | Return 409 for each changed write and 404 for the unauthorized read. Return no private details. |
| C41. Start empty. Pause before a first submit, then lift the pause. | Return 503 with `intake_paused`. Count zero until explicit resumption, then one. Separately throttle submit and recover. Return 429 with `intake_throttled` and `Retry-After`. Preserve the mode and deadline across reload. |
| C28. Recover with no match, unavailable history or a known retirement marker. | Return 409 with `recovery_unresolved`, 503 with `replay_unavailable` or 410 respectively. None creates a report. |

## Migration review

@Zyxavy owns migration design. @STR4T-coder checks browser inputs and private output. The [database guide](database.md#storage-changes-for-draft-05) records both sets of missing constraints. The old baseline commits schema changes. Do not apply it over an existing database. The earlier PGlite result covers an isolated baseline only.

| Order and scope | Proposed storage decision | Failure to rehearse |
|---|---|---|
| 1. B03, B05 | Create versioned schemas and separate non-owner roles. Preserve the submitted source edition, including an unknown edition. Review the source tuple index and one-current-mapping rule. | Start empty and upgrade a populated fictional copy. Preserve leading zeros. Keep unmatched sites. Reject unauthorized direct reads. |
| 2. B06, B27 | Narrow the old receipt length rule to the exact path format. Bind report, access and replay records in one transaction. Preserve original time, initial state and comparison version. Pair each token digest with its key version. Serialize intake across versions. | Fail between inserts and expect no partial records. Race equivalent requests on two native PostgreSQL connections, including during key rotation. Expect one report. Retain a retirement decision across restore. |
| 3. B08, B09, B28 | Bind files to the report and client file ID. Check ownership and digest before completion. Keep revocations independent of restored copies. | Reject another report's file. Reconcile an interrupted transfer. Reject a revoked staff session after restore. |
| 4. B10 through B12 | Preserve active link and office uniqueness, original assignment, dated repair cycle, selected follow-ups, prior ticket and relay evidence. Check case version under the same transaction as the event and job. | Race two editors. Reject the stale update. Reassign before dispatch and verify that the old destination receives nothing. |
| 5. B13, B15 | Bind each public revision to its approval, ordered events and exact media grants. Restrict public reads to approved copies. | Reject a mismatched revision. Restore an older backup and apply later withdrawals before opening reads. |

Review existing unique indexes before adding any. Compare query plans for receipt lookup, active assignment, pending jobs and due deliveries against representative fictional data. Measure write cost as well as read time. Rehearse a failed upgrade on a disposable copy. Stop writes, restore the last verified copy, reconcile later denials and compare counts before retrying. Record the migration revision and outcome.

## Phase 7 work order

The [stack choices](../adr/phase-6-9.md) are planning defaults. The [January brief](../for-humans/planning/january-4.md) lists the decisions for mentors. Local fictional work can proceed independently of a live agreement.

| Stage | Owner and dependency | Evidence for the proposed commit |
|---|---|---|
| 7.1 Local service, B03 | @Zyxavy starts with a clean checkout. | The other fellow can start, reset and test the isolated service. Verify a failing fixture stops CI. |
| 7.15 Architecture review | Both fellows review the [system design and experiments](phase-7-15.md) after 7.1. | Record the local storage decisions before 7.2 and keep hosting approvals separate. |
| 7.2 Storage, B03 and B05 | @Zyxavy uses 7.1. | Run the first two migration reviews above on disposable native PostgreSQL. Demonstrate site-only input and a versioned source. Keep the full importer open. |
| 7.3 Intake, B06 | @Zyxavy uses 7.2. | Commit the receipt and replay data together. Verify C02, C04 and rollback. No outbound delivery. |
| 7.4 Recovery, B27 | @Zyxavy uses 7.3. | Pass the concurrent, lost reply, conflict, pause, throttle and unavailable history cases in the receipt record. |
| 7.5 Browser integration, B07 | @STR4T-coder uses the B04 prototype and 7.4. | Handle malformed replies and repeat the receipt record through a real local HTTP connection. Check shared-device cleanup. |
| [7.6 Rehearsal](phase-7-6.md) | Both fellows repeat 7.5 independently. | Record revision, actual time, counts, unresolved checks and owners. Present the simulator separately if a dependency is missing. |

Stop the demonstration on duplicate writes, a leaked credential or an external send. Retain safe failure evidence and repeat after correction. Completing this sequence leaves the full B05 importer, integrated B17 tests, B25 device work and release decisions open.
