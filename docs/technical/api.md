# Resolba API contract

Draft 0.3.0 describes 34 operations under `/api/v1`. The [OpenAPI document](../../specs/openapi.yaml) defines the wire format. The [case rules](case-rules.md) govern decisions and [access rules](security.md) govern every read and write. Use fictional local exchanges only. The partner routes describe proposals for review. No remote endpoint, approved identity provider or production credential is implied.

## Try the contract

From the repository root, run `uv run --python 3.12 specs/check_contract.py`. The first run may fetch Python dependencies. The [checker](../../specs/check_contract.py) validates the document, operation security declarations, selected response headers, mutation keys, [fictional payloads](../../specs/examples/contract-examples.json), negative cases and the paired exports. Each payload illustrates one schema independently. IDs, dates, digest placeholders and versions do not form a live session.

The checks never send a request. Once the service exists, run the corresponding [acceptance scenarios](testing.md) against actual permissions, storage, concurrency, network failures and restored data.

## Reading and changing a report

| Task | Operations and expected behavior | Trace |
|---|---|---|
| Start from a portal or directly | Resolve the source server-side. Filter public suggestions by approved reference. An optional suggested public ID never replaces required site context or a reference. Ignore a withdrawn suggestion after checking replay identity. | C01–C03, C07, C14, C30 |
| Submit and recover | Use the [intake comparison and replay order](offline-protocol.md#processing-order). A new report returns 201. An identical authorized replay returns 200 with the original receipt. A changed request in that scope returns 409. | C03, C04, C28, C41 |
| Track and follow up | Send the receipt ID in the private path and its secret in the report header. Return a reviewed timeline even if empty or unpublished. Omit inaccessible case IDs, linked reports and private evidence. A follow-up starts private review. | C04, C06, C39 |
| Transfer one image | Reserve with a stable client ID, byte count, digest, MIME type and representation. PUT the bytes to that ID, query status after a lost reply, then complete with matching size and digest. An expired session can be renewed for unchanged bytes. A rejected file leaves the receipt valid. | C05, C25–C29 |
| Screen and group | Read the scoped queue and detail, then submit the displayed version. A reviewer can request information, create a case, link or unlink. Require a resident-safe message when requesting information. Split selected links into a new case or merge all source links into a versioned target. | C06, C07, C09 |
| Route and reconcile | Assign the approved office, authorize the dispatch and check the delivery queue. A timeout enters manual review. Distinguish a desk entry, memorandum, destination receipt and explicit office acknowledgment. | C08, C37, C38, C42–C44 |
| Decide and verify | Use current case and cycle IDs. A closure needs a disposition plus authorized evidence or a reason it is unavailable. Only an independent reviewer may confirm a repair. An accepted dispute reopens the case atomically. | C09–C12, C39 |
| Publish and withdraw | Approve only the exact reviewed projection. Check case version and prior publication version, using zero before first publication. Every public media ID must match an approved derivative and revision. Withdrawal blocks reads, exports, media and stale rebuilds. | C13, C40 |
| Administer access | Check administrator role, MFA, expiry and office scope. Derive the acting identity from authentication. A second authorized reviewer approves a publisher grant. Reject self-grants and revoke all affected access immediately. | C09, C23 |

The upload contract covers whole pilot photographs. Enforce the [pilot limits](security.md) including decoded size, quarantine and consent. Keep formal resumable original transfers under B29 pending separate policy. Staff preview and public media reads serve sanitized bytes only.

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
| 429, 503 | Respect retry guidance and preserve the original operation. An intake pause must still allow valid receipt recovery. |

## Case exports

Request `GET /api/v1/public/exports/cases` with `Accept: application/json` or `Accept: text/csv`. Version 1.0 [JSON](../../specs/examples/cases.json) carries the generation time, reviewed case revisions, events and optional approved media IDs. The [CSV](../../specs/examples/cases.csv) contains one row per public case and omits event and media collections. Use UTF-8, comma separation, double-quoted fields when needed and doubled embedded quotes. Keep identifiers as strings, including leading zeros. Empty optional cells mean unknown or withheld. Use lowercase booleans and UTC timestamps. Exclude spreadsheet formulas during projection review.

Use this exact column order.

```text
schema_version,generated_at,public_id,publication_version,summary,source_system,dataset,source_key,source_version,stage,responsible_organization,processing_state,disposition,verification_state,overdue
```

Repeat the manifest fields on every row. Flatten only `source_reference` into the five columns from `source_system` through `stage`. Keep an empty export header-only. Rebuild both formats from the same approved versions after withdrawal. The [COMPASS proposal](integrations.md) still needs DBM review. This export makes no claim of OC4IDS conformance.

## Storage work before implementation

The [Phase 2 baseline](database.md) supports core receipts, links, cycles, assignments and withdrawals. Plan additive migrations with each feature. Do not infer these records from logs or public summaries.

| Owner and work | Persistent information still needed |
|---|---|
| @STR4T-coder and @Zyxavy · B07, B10 | Private follow-ups, reviewed resident timeline, advisory suggestions and report versions |
| Both · B08, B28 | Reservation MIME, expected digest, transformation, review versions and immutable derivative identifiers |
| @Zyxavy · B10, B12 | Mutation replay results, delivery revisions and creation times, approved outbound snapshots and unmatched inbound reconciliation before a delivery is identified |
| Both · B09, B13, B15 | Grant requests and independent approvals, exact publication snapshots, structured approved references, media grants and correction tasks |
