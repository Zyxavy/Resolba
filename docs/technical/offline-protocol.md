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

1. Before the first send, use Web Crypto to generate a 256-bit secret and a random idempotency key for the report. Encode the 32-byte secret as 43 characters of unpadded base64url. When the user permits local storage, save the credentials with the fixed canonical input and consent. Use the approved online fallback if secure randomness is unavailable.
2. Send `POST /api/v1/reports` with `X-Report-Token` and `Idempotency-Key`. The server rechecks the source, issue category, limits and abuse controls. A fresh session, rate limit or challenge leaves the retry identity unchanged. Partner adapters use their own source-event deduplication rules.
3. Commit the report, keyed token digest, scoped operation key, body hash and receipt in one transaction. The digest uniquely identifies the report. The server returns 201 for creation, 200 for a matching retry and 409 for a mismatch, without exposing another report. A different token cannot recover the original receipt. The server never stores the plaintext token or echoes it in the response. Keep headers, bodies and secrets out of logs. Keep the mapping while the report and credential are valid. Follow approved rules for revocation and expiry. Keep a minimal deletion marker where lawful and needed to prevent duplicate creation. Require reconciliation if retry history expires.
4. If the response is lost after commit, retry with the same token, key and request body, even after a restart or an expired abuse-check session. The private status endpoint requires the receipt ID and the same token. Provide a way to copy or save the credential safely. Keep both the credential and receipt ID out of public links. If local storage or the credential is lost, recovery depends on whether an approved optional contact method is available. On shared devices, keep credentials in memory, warn that a reload clears them and offer a safe way to copy them before sending.
5. Mark the report received only after an authenticated HTTPS response confirms the receipt. Keep ambiguous responses pending for retry and track attachments separately. Independently created submissions can still produce duplicates.

## How we transfer evidence

Save text first. Let the resident preview optional resizing or compression. Record the transformation, source and accuracy separately. Start with up to three images under the [upload limits](security.md). Transfer one at a time on low-memory devices.

The following upload operations still need an OpenAPI contract.

1. Reserve a short-lived session with the report token, stable device-generated evidence ID, representation and size. Restrict the session to the authorized operations.
2. Upload to quarantine. If the reply is ambiguous, query the session. Renew an expired session with the same evidence ID.
3. Finalize the upload and check the server digest and size. Enforce report ownership and safe retries on reservation and completion.
4. Show byte progress when available. Transfer completion leaves validation and publication pending. Retry failed files individually or continue with incomplete evidence. Preserve the text receipt.

Before B28 and B29, agree on the upload contract. Formal transfers require policy approval. Preserve original bytes in restricted storage. Support resumable chunks or multipart uploads with expiry and reconciliation. Verify the full digest. Label compressed copies accurately. Require quarantine, bounded decoding, metadata review, a separate sanitized copy and human approval. See [verification](verification.md) and [security](security.md).

## How we retry, remove local data, and update the app

Give the sync coordinator a short device-local lease so two tabs avoid concurrent sends. Enforce uniqueness on the server. Try sending when the app opens, the connection changes, the user retries or Background Sync runs on a supported browser. Confirm availability with the server.

Retry timeouts, network failures and transient 5xx responses. Increase the delay with small random variations. The proposed range is 2 seconds to 5 minutes. After five consecutive failures, pause until the next foreground or manual attempt. For 429 responses, honor `Retry-After`. Stop and ask the user to act on invalid 4xx responses, conflicts or expired or revoked credentials. Send only queued drafts with consent and stop retries after cancellation. Show each item's progress and the total waiting to send.

Delete local content and files after receipt and attachment reconciliation. Keep credentials only by choice. Check abandoned drafts on the next visit after the proposed seven-day expiry. Warn before deleting pending items. A closed browser cannot guarantee a timer. Clearing device data leaves server records intact.

Test database migrations and worker upgrades with queued reports. Never force a reload during transfer. Revalidate older schemas without losing drafts. Offer manual recovery when migration fails. Exclude private data, cases and media from worker caches. Keep secrets out of telemetry. See [data governance](data-governance.md), [operations](operations.md) and [tests C25 through C29](testing.md).

See the [glossary](../glossary.md) for terms and abbreviations.
