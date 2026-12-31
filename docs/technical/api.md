# Resolba API contract

Draft 0.6.0 describes 39 operations under `/api/v1`. The [OpenAPI document](../../specs/openapi.yaml) defines the wire format. The [case rules](case-rules.md) govern decisions and [access rules](security.md) govern every read and write. Use fictional local exchanges only. The partner routes describe proposals for review. No remote endpoint, approved identity provider or production credential is implied.

## Changes in draft 0.6

This revision changes request and response formats before the first build. Apply the [storage changes](database.md#storage-changes-for-draft-06) and use the [acceptance checks](testing.md#phase-675-acceptance-checks) with the earlier scenarios.

* Preserve case. Public case IDs, media IDs and adapter names use 1 to 200 ASCII letters, digits, underscores or hyphens. Operation keys use 16 to 128 characters in the same set. Claim references use 1 to 80. The receipt rule remains 22 characters. These limits do not change external project references or UUIDs.
* A private status pairs `claim_ref` with `claim_recorded_at`. Use the time the service recorded that repair claim, even when no timeline entry is visible. Omit both fields when the resident has no eligible claim.
* Each `StaffReport.follow_ups` entry now wraps the observation with its server receipt time and stable ID. `AssessmentInput.follow_up_ids` lists the observations considered. An assessment based on other evidence alone supplies an empty list. Require a nonblank rationale. See the [decision rules](case-rules.md#agency-decision-and-independent-verification).
* Reserve `disputed` for the assessment and the retired cycle. After acceptance, return `in_progress` with no current disposition and `not_applicable` verification.

The draft narrows the event types each reader can receive. The service must select authorized events before formatting a response. Omit unknown types and flag them for private review. Never rename a private event to fit another audience. Review free text, dates and organization names even when the type is allowed.

| Reader | Permitted history |
|---|---|
| Resident | `TimelineEvent` contains reviewed entries for this report. Only the intended resident can see a `response_relayed` entry for their link. |
| Assigned office | `AgencyCase.history` contains approved office events. Exclude personal relays, proof and recipient information. |
| Liaison | `LiaisonContext.replies` lists eligible replies and progress updates. Keep authorized recipient choices separate. Check both selections again before recording a relay. |
| Verifier or publisher | Require a [scoped read](staff-screens.md#decisions-before-live-use) before enabling the action. A staff login alone grants no access to raw reports. |
| Public | `PublicCase.events` contains only events in the approved revision. A dispute notice needs its own safe summary. No personal relay time may appear in a page or export. |

## Changes in draft 0.5

These are proposed contract changes before the first build. The [storage changes](database.md#storage-changes-for-draft-05) still need a migration design. See the [audit decisions and checks](testing.md#phase-65-acceptance-checks).

* Generate each private receipt reference on the server as 22 random, case-sensitive characters drawn from ASCII letters, digits, underscore and hyphen. Check uniqueness before commit. Preserve it exactly across tracking, follow-ups and file operations. Reject other forms. Never use the reference as the recovery secret.
* Return the displayed edition as `source_version` when available. A resident can send it back inside `source_reference`. Preserve the claim separately from the edition staff verify.
* On a linked private status, supply `verification_state` with `processing_state`. Return an opaque `claim_ref` only for an authorized repair claim. A new confirmation or dispute needs it in `FollowUpInput`. Retain historical unscoped observations for clarification.
* Use `CaseUpdateInput` for new writes. The base `CaseUpdate` and `FollowUp` examples illustrate event and observation fields. They do not define the required context for a new relay or dispute.
* Return the active `assignment_id` on the reviewer case when assigned. Require it on each new referral and preserve it on the delivery. The assigned office receives only its approved material.
* Return all authorized case evidence IDs even if several linked reports contribute more than 20. Fetch previews separately. The 20-item selection limits still apply to a single referral, transition or assessment.

## Try the contract

Run `uv run --locked --python 3.12 specs/check_contract.py` at the repository root. The first run may fetch the versions in the [dependency lock](../../specs/check_contract.py.lock). The [checker](../../specs/check_contract.py) validates the document, operation security declarations, selected response headers, mutation keys, [fictional payloads](../../specs/examples/contract-examples.json), negative cases and the paired exports. The examples do not form a live session.

The checks never send a request. The dispute examples share one follow-up ID across the submission result, staff report and assessment. The checker compares that ID and the observation. Once the service exists, run the corresponding [acceptance scenarios](testing.md) against actual permissions, storage, concurrency, network failures and restored data.

## Reading and changing a report

| Task | Operations and expected behavior | Trace |
|---|---|---|
| Start from a portal or directly | Resolve the source server-side. Filter public suggestions by approved reference. An optional suggested public ID never replaces required site context or a reference. Ignore a withdrawn suggestion after checking replay identity. | C01 through C03, C07, C14, C30 |
| Submit and recover | Use the [intake comparison and replay order](offline-protocol.md#processing-order). Send `Intake-Mode: submit` on the first attempt. Send `Intake-Mode: recover` after an uncertain result. Only the first mode can create a report. A new report returns 201. An identical authorized replay returns 200 with the original receipt. A changed request in that scope returns 409. | C03, C04, C28, C41 |
| Track and follow up | Send the receipt ID in the private path and its secret in the report header. Return a reviewed timeline even if empty or unpublished. Omit inaccessible case IDs, linked reports and private evidence. A correction, confirmation or dispute starts private review. Preserve the original submission. | C04, C06, C39 |
| Transfer one image | Reserve with a stable client ID, byte count, digest, MIME type and representation. PUT the bytes to that ID, query status after a lost reply, then complete with matching size and digest. An expired session can be renewed for unchanged bytes. A rejected file leaves the receipt valid. | C05, C25 through C29 |
| Screen and group | Read the scoped queue and detail, then submit the displayed version. A reviewer can request information, create a case, link or unlink. Require a safe message for information requests, rejections and referrals. Split selected links into a new case or merge all source links into a versioned target. | C06, C07, C09 |
| Route and reconcile | Assign the approved office, authorize the dispatch and check the delivery queue. A timeout enters manual review. Distinguish a desk entry, memorandum, destination receipt and explicit office acknowledgment. | C08, C37, C38, C42 through C44 |
| Decide and verify | Use current case and cycle IDs. A closure needs a disposition plus authorized evidence or a reason it is unavailable. Only an independent reviewer may confirm a repair. An accepted dispute reopens the case atomically. | C09 through C12, C39 |
| Publish and withdraw | Approve only the exact reviewed projection. Check case version and prior publication version, using zero before first publication. Every public media ID must match an approved derivative and revision. Withdrawal blocks reads, exports, media and stale rebuilds. | C13, C40 |
| Administer access | Check administrator role, MFA, expiry and office scope. Derive the acting identity from authentication. A second authorized reviewer approves a publisher grant. Reject self-grants and revoke all affected access immediately. | C09, C23 |

The upload contract covers whole pilot photographs. Enforce the [pilot limits](security.md) including decoded size, quarantine and consent. Keep formal resumable original transfers under B29 pending separate policy. Staff preview and public media reads serve sanitized bytes only.

## Office work

An assigned officer opens `GET /staff/cases/{case_id}/agency`. Return the approved description, site, instructions, assigned office, permitted evidence, prior replies and allowed actions. Include a deadline only when an approved clock applies. Exclude report identifiers and private reviewer notes. Use the reviewer detail operation only for actors who hold that permission. Recheck assignment on every action.

Use `POST /staff/cases/{case_id}/updates` for [office replies and relays](case-rules.md#office-replies-and-relays). For a relay, the liaison supplies the earlier reply ID, one active `recipient_link_id` and a private `proof_ref` for that resident's receipt. Reject a stale case version with 409. An update cannot change the workflow state. Review messages separately before exposing them to residents or the public.

### Tickets that predate Resolba

An authorized liaison reads `GET /staff/cases/{case_id}/liaison` for the current version, private ticket states, eligible replies and permitted recipient links. Use distinct labels within the case. The server must verify the intended recipient against the authorized desk record. Keep names, contacts and receipt credentials out of this response. If staff cannot distinguish recipients, leave the relay unrecorded.

Use `POST /staff/cases/{case_id}/prior-tickets` for the [existing ticket procedure](integrations.md#existing-tickets). Each action checks the case version and authority, records its evidence privately and increments the version once. The response identifies the ticket state, event and updated version. None of these actions creates an outbound job. Keep partner callbacks for Resolba deliveries on their existing route.

For example, a fictional desk has already linked ticket `fictional-desk-42`. The [examples](../../specs/examples/contract-examples.json) show a `PriorTicketInput` reply at version 3. The result identifies the event at version 4. The liaison reads that event in `LiaisonContext` and records a relay for Report A using `CaseUpdateInput`. Report B receives no personal relay event.

For duplicate closure, staff must supply `retained_case` with its version. A partner supplies `retained_case_ref` in its own namespace. Check the target and save the link under the [case rules](case-rules.md#agency-decision-and-independent-verification). A partner cannot choose an internal case ID.

## Authorization and replay

Use `X-Report-Token` only for the resident's intake and receipt-scoped operations. Staff use the proposed bearer scheme. For the proposed partner adapter use mutual TLS with an approved identity mapping. Recheck all parent and nested resources, including cursors, files and replayed results. Keep requests, credentials and private route identifiers out of logs. Return `Cache-Control: no-store` for private responses and current public projections.

For writes after intake, issue a separate `Idempotency-Key` per action. Scope it to principal, method and concrete resource. Compare the complete body, or MIME type and file digest for binary writes. Replay the committed result only while still authorized. Reusing the key for different input returns 409. To correct an action, refresh the affected versions and use a new key. Check the replay record before rejecting a stale version caused by the original successful write.

Partner exchanges use the authenticated adapter and source event ID instead of a staff key. The worker constructs `PartnerReferral` from an approved referral with partner-scoped references. Never forward the internal approval request. Verify sender, timestamp, destination, revision, event identity and explicit delivery proof. Repeated identical events return a duplicate outcome. Conflicting or unknown events stay in reconciliation. An external decision must satisfy the same rules as an office write. Keep F18 disabled without Bisto approval. See [integration order and ownership](integrations.md).

## Errors

Return only `code`, a safe `message` and an opaque `request_id`. Do not echo the submitted fields. For example, a stale edit can return HTTP 409 with the following fictional body.

```json
{"code":"stale_version","message":"Refresh this case before saving.","request_id":"example-request"}
```

| HTTP | Meaning and client action |
|---|---|
| 400, 422 | Malformed or invalid input. Correct only after confirming no record was created. |
| 401, 403, 404 | Reauthenticate, stop unauthorized access or conceal an unrelated resource. Return 404 for wrong-token private status. |
| 409 | Changed replay, stale version or conflicting link. Reconcile before another write. |
| 410 | Expired upload session or unusable replay credential. Renew only the upload when permitted. |
| 413, 415 | Reject an oversized or unsupported file. Keep the written report. |
| 429, 503 | For report submission and recovery, follow the [intake decision table](offline-protocol.md#decide-what-to-send-next). Only the documented response for this attempt can confirm refusal. A pause still allows valid recovery. |

## Case exports

Fetch the [manifest](../../specs/examples/manifest.json) at `GET /api/v1/public/exports/cases/manifest`. Match each download's `Dataset-Version` header to `dataset_version`. The schema version describes the file layout. The dataset version identifies the exact edition. The publisher must issue a new edition after any correction or withdrawal.

Check the SHA-256 digest of each file's exact bytes before parsing. Count case rows without the CSV header. The manifest records the same row count for both formats. If the version, digest or count differs, discard the pair and fetch the current manifest again. Follow its correction and withdrawal instructions. Stop public downloads during a rebuild if an older file still contains withdrawn data.

Request `GET /api/v1/public/exports/cases` with `Accept: application/json` or `Accept: text/csv`. Version 1.0 [JSON](../../specs/examples/cases.json) carries the generation time, reviewed case revisions, events and optional approved media IDs. The [CSV](../../specs/examples/cases.csv) contains one row per public case and omits event and media collections. Use UTF-8, comma separation, double-quoted fields when needed and doubled embedded quotes. Keep identifiers as strings, including leading zeros. Empty optional cells mean unknown or withheld. Use lowercase booleans and UTC timestamps. Exclude spreadsheet formulas during projection review.

Use this exact column order.

```text
schema_version,generated_at,public_id,publication_version,summary,source_system,dataset,source_key,source_version,stage,responsible_organization,processing_state,disposition,verification_state,overdue
```

Repeat the schema version and generation time on every row. Use the five source columns for `source_reference`. Keep an empty export header-only. Rebuild both formats from the same approved versions after withdrawal. The [COMPASS proposal](integrations.md) still needs DBM review. This export makes no claim of OC4IDS conformance.

## Storage work before implementation

The [database design](database.md) defines the proposed records. These service checks still need implementation and tests.

| Owner and task | Work to verify |
|---|---|
| @STR4T-coder and @Zyxavy, B07 and B10 | Check the report version and increment it on review. Write corrections as follow-ups. Show each resident their own reviewed timeline. |
| Both, B08 and B28 | Compare declared and received bytes, type and digest. Bind every derivative to its evidence and check review permission at read time. |
| @Zyxavy, B10 and B12 | Authorize mutation replays and load the original result by its locator. Freeze each approved referral. Hold unmatched callbacks privately until a reviewer reconciles them. |
| Both, B09, B13 and B15 | Verify independent grants, compare approved snapshots, enforce media grants and replace withdrawn exports. Test the restore procedure before real intake. |
