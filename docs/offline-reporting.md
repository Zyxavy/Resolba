# Offline-capable reporting and synchronization

After the first online visit, citizens can draft a report without a connection and choose to send it later. The app will show whether the draft is on the device, waiting to send, or received by the server. The reporting form must work on inexpensive phones.

This proposed design covers architecture decisions 012–014. Mayne owns the client and security work. Kent owns the backend interface and worker. Test storage and network behavior on supported devices and obtain privacy approval before the pilot.

## What works online and offline

We will make basic online reporting available directly in a browser, without requiring installation. SSR or progressively enhanced HTML provides accessible first load; a previously loaded service worker caches only the versioned app shell and assets. Offer install where supported, never block browser use. Offline staff writes, first-ever offline access, full national project search, offline public case history and maps are out of scope. Previously downloaded, explicitly approved nonsensitive reference metadata may be used with source date; otherwise submit unmatched context. We will not download map tiles automatically. Keep private endpoints and all case/media responses network-only; public withdrawals must not be undermined by stale caches. Offline capture is not an official government submission.

## Records on the device and their allowed status changes

We propose IndexedDB, a browser database that can store structured records and files, with Dexie as a candidate helper library. Our local records are: `drafts`, `outbox`, `evidence_blobs`; schema-versioned transactional writes. Opt-in to persistent device storage after a clear shared-device warning; online-only mode remains available. Request persistent storage where supported but handle quota, denial, eviction and private browsing. We will not promise recovery after storage loss. Capture GPS (Global Positioning System) only with permission, record accuracy/source and observed time; manual context works without GPS. File picker/camera optional. Store sensitive blobs only after informed opt-in.

![Offline report states for drafting, queueing, cancellation, sending, retry, receipt, and evidence transfer](assets/diagrams/offline-reporting.png)

[Editable Excalidraw diagram](assets/diagrams/offline-reporting.excalidraw)

`Complete` means transfer is complete. Agency action and publication have separate statuses. After a send attempt, reconcile with the server before assuming cancellation. Preserve any request the server might have committed. Retry the original operation to recover its receipt, then use the approved follow-up workflow for corrections. Rebuild the operation only after the server confirms a validation error occurred before it created a record. Reconcile an uncertain result before creating another report.

## How anonymous submissions and receipt recovery work

1. Before the first send, use Web Crypto to generate a 256-bit secret and a random idempotency key for the report. Encode the 32-byte secret as 43 characters of unpadded base64url. When the user permits local storage, save the credentials with the fixed canonical input and consent. Use the approved online fallback if secure randomness is unavailable.
2. Send `POST /api/v1/reports` with `X-Report-Token` and `Idempotency-Key`. The server rechecks the source, issue category, limits and abuse controls. A fresh session, rate limit or challenge leaves the retry identity unchanged. Partner adapters use their own source-event deduplication rules.
3. Commit the report, keyed token digest, scoped operation key, body hash and receipt in one transaction. The digest uniquely identifies the report. The server returns 201 for creation, 200 for a matching retry and 409 for a mismatch, without exposing another report. A different token cannot recover the original receipt. The server never stores the plaintext token or echoes it in the response. Keep headers, bodies and secrets out of logs. Keep the mapping while the report and credential are valid. Follow approved rules for revocation and expiry. Keep a minimal deletion marker where lawful and needed to prevent duplicate creation. Require reconciliation if retry history expires.
4. If the response is lost after commit, retry with the same token, key and request body, even after a restart or an expired abuse-check session. The private status endpoint requires the receipt ID and the same token. Provide a way to copy or save the credential safely. Keep both the credential and receipt ID out of public links. If local storage or the credential is lost, recovery depends on whether an approved optional contact method is available. On shared devices, keep credentials in memory, warn that a reload clears them and offer a safe way to copy them before sending.
5. Mark the report received only after an authenticated HTTPS response confirms the receipt. Keep ambiguous responses pending for retry and track attachments separately. Independently created submissions can still produce duplicates.

## How we transfer evidence

We save the report text first so a failed photograph upload does not prevent the citizen from obtaining a receipt. Each attachment is linked separately using a stable evidence identifier generated on the device. Standard mode: optionally resize/compress preview, record transformations, source/accuracy separately; send received bytes to scoped quarantine. Start with at most three images and existing security caps; one upload at a time on low-memory devices. Retry individual files; never resend whole report. Proposed evidence protocol (not yet in OpenAPI): reserve upload with report token, stable client evidence ID, representation and size, server returns short-lived session restricted to permitted operations; upload bytes, finalize and verify server digest/size; query session status on ambiguous response. Reservation/finalization must be idempotent and enforce report ownership. Expired session refreshes same evidence ID, not new evidence. User can continue without failed photos; report remains received and evidence incomplete. Client may show byte progress when available; completion is not validation or public approval.

Formal mode only after policy approval: preserve original bytes, resumable chunk or multipart upload with expiry/reconciliation, final full-file digest and restricted storage; do not imply compressed copies are originals. Quarantine, bounded decode, metadata extraction, separate sanitized derivative and human publication review remain mandatory. See [verification](verification.md) and [security](security.md). Upload routes are intentionally pending detailed implementation contracts; settle before B28/B29.

## How we retry, remove local data, and update the app

Give the sync coordinator a short device-local lease so two tabs avoid concurrent sends. Enforce uniqueness on the server. Try sending when the app opens, the connection changes, the user retries or Background Sync runs on a supported browser. Confirm availability with the server.

Retry timeouts, network failures and transient 5xx responses. Increase the delay with small random variations. The proposed range is 2 seconds to 5 minutes. After five consecutive failures, pause until the next foreground or manual attempt. For 429 responses, honor `Retry-After`. Stop and ask the user to act on invalid 4xx responses, conflicts or expired or revoked credentials. Send only queued drafts with consent and stop retries after cancellation. Show each item's progress and the total waiting to send.

After confirmed receipt and evidence reconciliation, delete local request content and blobs; retain credential only with explicit user choice. Seven-day proposed abandoned-draft expiry on next access, warning before deleting pending items. We never claim browser timers run while closed. Clear local data does not erase server reports. Test versioned IndexedDB migrations and service worker update with queued reports; no forced refresh during active transfer. Revalidate stale schema against server without losing draft; require manual recovery if unsupported. No staff/private records in service worker cache, no tokens in telemetry, no public case/media caching. See [data governance](data-governance.md), [operations](operations.md), [testing](testing.md) C25–C29.

## Abbreviations used in this document

**API** (application programming interface); **ADR** (architecture decision record); **SSR** (server-side rendering); **GPS** (Global Positioning System); **HTTPS** (Hypertext Transfer Protocol Secure); **HTML** (HyperText Markup Language); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
