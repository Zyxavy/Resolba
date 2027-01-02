# Offline-capable reporting and synchronization

After the first online visit, citizens can draft a report without a connection and choose to send it later. The app will show whether the draft is on the device, waiting to send, or received by the server. The reporting form must work on inexpensive phones.

This proposed design covers architecture decisions 012 through 014. @STR4T-coder owns the client and security work. @Zyxavy owns the backend interface and worker. Test storage and network behavior on supported devices and obtain privacy approval before the pilot.

## What works online and offline

Serve an accessible form as HTML on the first visit. Offer installation where available. Cache the versioned shell and assets after that visit. Permit approved nonsensitive lookup records with source dates. Accept unmatched reports when lookup fails.

Require a connection for staff changes, the first visit, nationwide search, maps and public case history. Never download map tiles automatically. Fetch private endpoints, cases and media over the network so withdrawals take effect. A local draft establishes no agency receipt.

## Records on the device and their allowed status changes

The proposed IndexedDB stores are `drafts`, `outbox` and `evidence_blobs`. Version the schema and write records in transactions. Dexie remains a candidate. Explain shared-device risks and ask before saving content or files. Keep online-only use available.

Request persistent storage where supported. Handle denial, quotas, eviction and private browsing. Recovery after data loss is uncertain. Ask before reading location. Record accuracy, source and observation time. Accept manual descriptions without location access or a camera.

![Offline report states for drafting, queueing, cancellation, sending, retry, receipt, and evidence transfer](../assets/diagrams/offline-reporting.png)

[Editable Excalidraw diagram](../assets/diagrams/offline-reporting.excalidraw)

`Complete` means transfer is complete. Agency action and publication have separate statuses. After a send attempt, reconcile with the server before assuming cancellation. Preserve any request the server might have committed. Retry the original operation to recover its receipt, then use the approved follow-up workflow for corrections. Rebuild the operation only after the server confirms a validation error occurred before it created a record. Reconcile an uncertain result before creating another report.

## How anonymous submissions and receipt recovery work

Generate a fresh 256-bit secret and random operation key with Web Crypto before the first attempt. Encode the 32-byte secret as 43 characters of unpadded base64url. If secure randomness is unavailable, keep the form editable and disable submission and queueing. Explain how to try a supported browser. Never substitute a weaker secret.

Send `POST /api/v1/reports` with `X-Report-Token` and `Idempotency-Key`. Set `Intake-Mode: submit` for a new send. Before transmission, record the attempt as uncertain in the same place as its credentials. If a crash or timeout leaves that state in place, send `Intake-Mode: recover` with the frozen credentials and body. Keep the mode outside the body comparison. Recovery can never insert a report.

Freeze the input and credentials before sending. Persist them together only with explicit consent to store the credential and queue the report. Keep shared-phone submissions in memory. A fresh abuse challenge or session never changes the operation. Partner events use separate source-event deduplication.

### Decide what to send next

Keep the mode, attempt number, outcome, retry time and consent with the queued request. Save each transition in one device transaction. If a persistent queue cannot record the attempt, stop before sending. Shared phones use memory only. Ignore a late refusal for an older attempt. An authenticated receipt for the original operation ends the wait and stops retries.

| Result of the current attempt | Next action |
|---|---|
| First send or authorized resumption receives 503 with `intake_paused` | The service checked the scope and refused this new write. Keep the original request. After the pause, require "Resume sending" before another `submit`. |
| 429 with `intake_throttled` and a retry delay | The service refused this attempt before writing. Wait for `Retry-After`. Keep the prior mode. Retry a send only under valid consent. Retry a recovery as recovery. |
| 503 with `replay_unavailable` | Stop automatic sends. Wait until staff can check history again. Use only `recover` on return. |
| Lost reply, interrupted attempt, unexpected code or unrecognized error body | Preserve uncertainty. Use only `recover`. A generic gateway error gives no evidence about a commit. |
| 409 with `recovery_unresolved` | Keep the attempt available for another check. Explain the risk before the resident deliberately starts a separate report. |
| 409 with `operation_conflict` or a known retired credential | Stop. Never resubmit edited text under the old identity. Follow the recovery guidance below. |

Only a valid response to the current, previously unambiguous send can restore permission to use `submit`. A refusal during recovery cannot clear earlier uncertainty. On restart, preserve a confirmed refusal, including the requirement to resume manually. Treat missing or inconsistent attempt history as uncertain. A plain draft never authorizes a send.

### When two submissions match

If the resident saw an edition, freeze its exact `source_reference.source_version` with the draft. Include that submitted value in the comparison. Omit it when unknown. Never refresh it during a retry or infer one for an old draft. A later server lookup stays outside the frozen body.

For version 1, compare the complete [ReportInput](../../specs/openapi.yaml) object before applying defaults or looking up a source. Reject malformed JSON, duplicate member names at any depth and invalid Unicode with 400. Compare decoded strings exactly. Ignore JSON formatting, escape spelling and object member order at every depth. Preserve spaces inside strings, case, leading zeros and timestamp spelling. Omission differs from an empty value. Never add later lookup results, server times, attachments or session data to the comparison.

For the stored body hash, serialize valid input as compact UTF-8 JSON with keys sorted recursively in ascending code point order. Escape double quotes and backslashes with a backslash, and control characters U+0000 through U+001F as lowercase four-digit Unicode escapes. Leave other characters literal. Store the comparison version with the hash and retain that rule for existing retries.

### Processing order

1. Check request limits, header syntax, JSON parsing and abuse controls. For throttling, return 429 with `intake_throttled` and `Retry-After` in seconds. Leave the operation unchanged. Apply the [reporter credential lifecycle](security.md#reporter-credential-lifecycle) to locate and serialize the operation across key versions. Never log credentials or request bodies.
2. Reject known expired or revoked credentials and retained deletion markers with 410. If replay history cannot be checked, return 503 with `replay_unavailable` and reconcile before accepting new work. For 410 or an unresolved history gap, stop automatic retries and offer help. Never silently create a replacement. Retention and marker policy require operator approval before live use.
3. For a valid existing operation, return 409 if the key or body differs. Otherwise return 200 with the original receipt, including its original triage state. Check this before applying a new intake pause, category change or source lookup. Use private status for current information.
4. If history is available but no matching operation exists for `recover`, return 409 with `recovery_unresolved`. A prior request may still be running. Never switch to `submit` automatically. For a new `submit`, return 503 with `intake_paused` during a pause. Otherwise validate the schema and current category rules. Return 422 on invalid input. Preserve an unresolved reference for review. Commit the report, access digest, scoped key, versioned body hash and original receipt atomically. Return 201 only after commit. If another request won the same scope, recheck the committed operation under steps 2 and 3. A different token identifies a separate scope and cannot retrieve the first receipt.
5. Confirm receipt only on a valid HTTPS success response. Keep uncertain attempts pending. Retry attachments independently. Independently created submissions can still produce duplicates.

### Expiry and reconciliation

| Record | Action |
|---|---|
| Unsent draft | Apply the [proposed device schedule](data-governance.md#device-local-data-and-cache-policy). Ask before deleting pending work. |
| Attempt with no confirmed result | Keep the original operation while the resident permits storage. Pause automatic retries at the retry limit. Offer a manual recovery check, an approved help channel or local deletion with a warning. |
| Active credential | Keep its replay record while the report and credential remain valid. Expiring a browser session leaves the credential unchanged. |
| Revoked or expired credential | Block access and replay. Return 410 for a known retired scope. Keep only an approved marker after deletion. |
| History missing after deletion or restore | Return 409 for an unmatched recovery. If the ledger is unavailable, return 503. Do not advise a new submission until staff can rule out an existing one or the resident knowingly chooses to start over. |

The operator and privacy officer must approve retention periods, marker contents and removal procedures under Q06. After a marker expires, the service cannot distinguish an old token presented as a new submission. The client must preserve the attempted flag across upgrades. Treat a legacy queue item with unknown send history as an attempt.

### Recovery on the device

| Situation | What the resident can do |
|---|---|
| Reply lost, original tab still open | Retry the frozen request with the same token and key. Keep it in memory on a shared phone. |
| Reply lost, app restarted with an intact authorized queue | Restore the same operation and retry under the original consent. A saved draft alone grants no sending permission. |
| Reply lost, tab closed without a saved queue or storage lost | A copied code alone cannot reconstruct the key and body. Show recovery guidance when the resident returns for help. Never infer failure, automatically recreate the submission or retain a hidden local marker. |
| Receipt already obtained | Use the receipt ID and secret together for private status. Neither alone nor an alert contact authorizes access. Keep both out of public links. |

Use the [shared-phone messages](ux.md#receipt-and-recovery) before sending and during recovery.

## How we transfer evidence

Save text first. Preview the compressed copy by default. Let the resident choose the original only when policy permits. Reserve the selected bytes and reuse them on retry. Never switch to the original automatically. Record the transformation, source and accuracy separately. Start with up to three images under the [upload limits](security.md). Transfer one at a time on low-memory devices.

The [API contract](api.md) proposes the following pilot operations.

1. Reserve a short-lived session with the report token, stable device-generated evidence ID, representation and size. Restrict the session to the authorized operations.
2. Upload to quarantine. If the reply is ambiguous, query the session. Renew an expired session with the same evidence ID.
3. Finalize the upload and check the server digest and size. Enforce report ownership and safe retries on reservation and completion.
4. Show byte progress when available. Transfer completion leaves validation and publication pending. Retry failed files individually or continue with incomplete evidence. Preserve the text receipt.

For B28, validate the whole-file contract with interrupted transfers. Agree on a separate resumable contract before B29. Formal transfers require policy approval. Preserve original bytes in restricted storage. Support resumable chunks or multipart uploads with expiry and reconciliation. Verify the full digest. Label compressed copies accurately. Require quarantine, bounded decoding, metadata review, a separate sanitized copy and human approval. See [verification](verification.md) and [security](security.md).

## How we retry, remove local data, and update the app

Give the sync coordinator a short device-local lease so two tabs avoid concurrent sends. Enforce uniqueness on the server. Try sending when the app opens, the connection changes, the user retries or Background Sync runs on a supported browser. Confirm availability with the server.

Choose the [next operation](#decide-what-to-send-next) before scheduling a retry. Increase the delay with small random variations between 2 seconds and 5 minutes. Honor longer server delays. After five consecutive failures, pause until the next foreground or manual attempt. A timer never overrides a pause, a cancellation or missing consent. Show each item's progress and the total waiting to send.

Delete local content and files after receipt and attachment reconciliation. Keep credentials only by choice. Check abandoned drafts on the next visit after the proposed seven-day expiry. Warn before deleting pending items. A closed browser cannot guarantee a timer. Clearing device data leaves server records intact.

Test database migrations and worker upgrades with queued reports. Never force a reload during transfer. Revalidate older schemas without losing drafts. Offer manual recovery when migration fails. Exclude private data, cases and media from worker caches. Keep secrets out of telemetry. See [data governance](data-governance.md), [operations](operations.md) and [tests C25 through C29](testing.md).

See the [glossary](../glossary.md) for terms and abbreviations.
