# Privacy impact assessment and shared-device review (B02 draft)

Prepared by @STR4T-coder on 31 December 2026 (status: **Proposed** working draft for @Zyxavy, the proposed operator, and the Data Protection Officer under [Q06](../overview/stakeholders.md#decisions-we-still-need-to-agree-on) and release gate [G1](../../technical/requirements.md#release-gates)).

This draft traces each proposed data class across the browser, local device storage, transport, quarantine, staff review, agency referral, public projection, exports, and backup restore. It does **not** constitute legal compliance certification or permission to accept real citizen reports. Reference framework: Philippine Data Privacy Act of 2012 (RA 10173 IRR, [R08](../research/sources.md)), [NPC Circular 2023-06](../../technical/data-governance.md#hosting-review), and [Executive Order 119](../../technical/data-governance.md#hosting-review).

---

## 1. Field-by-field data flow and proportionality map

| Data class | Browser memory / IndexedDB | Transport & API | Server / quarantine storage | Agency referral (`AgencyCase`) | Public page & exports | Proposed retention ([data-governance.md](../../technical/data-governance.md#proposed-retention-periods)) |
|---|---|---|---|---|---|---|
| **Site context, description, observation time** | Memory only by default; persisted in IndexedDB `drafts`/`outbox` only after explicit consent | HTTPS `POST /api/v1/reports`, `Cache-Control: no-store`, never in URLs or logs | Private report table; raw input separated from public summary | Approved redacted description & site only; raw report IDs omitted | Never raw; reviewed neutral summary only (`C13`) | Unsent local drafts: 7 days review; original report: review 90 days after administrative closure |
| **Project / contract reference (`source_reference`)** | Stored with draft; freezes displayed `source_version` (`Finding 3`) | Submitted in JSON body; leading zeros preserved | Private claim preserved separately from verified mapping | Approved source reference only | Approved public source reference only | Follows report/case retention |
| **Anonymous report credential (`X-Report-Token`, 256-bit) & `Idempotency-Key`** | Generated in memory via Web Crypto CSPRNG; persisted in IndexedDB `outbox` only with separate credential consent (`security.md`) | `X-Report-Token` header only; NEVER in URL, query string, `document.title`, or telemetry | Keyed digest + canonical body hash only (raw secret never stored or echoed) | Never shared with agency | Never public | Active replay record while valid; minimal deletion marker per operator TTL (`Q06`) |
| **Receipt reference (`receipt_id`, 22 chars)** | Displayed after commit; never placed in page title or URL | Path parameter on `/reports/{receipt_id}` (paired with `X-Report-Token`); logs redact private paths | Server-generated random 22-char base64url reference | Never shared with agency | Never public (public uses separate `public_id`) | Matches report retention |
| **Citizen photos & EXIF metadata** | Previewed as Canvas-resized EXIF-stripped copy (`1600px`, JPEG ~0.75, `client_processed`); stored in `evidence_blobs` only if consented; deleted after confirmed transfer | Reserved + PUT bytes + SHA-256 completion (`no-store`) | Private quarantine object store; server re-decodes under 25 MP / 10 MB caps and creates sanitized derivative | Permitted sanitized attachments only (max 20 per referral) | Approved sanitized derivative only after visual check for faces, plates, and homes (`T02`, `C13`) | Unused sessions: 24 h; rejected quarantine: 7 days; originals: 90 days post-closure unless legal hold |
| **Device GPS / precise location** | Hidden/omitted in B04/B25 prototype; never mandatory (`C02`) | Not collected in prototype; future `F16` observations require explicit consent | Separate provenance table (`photo_exif` / `device_gps` / `map_pin`) | Never raw reporter home/camera coordinates | Approved asset summary/medoid + uncertainty only | Matches evidence retention |
| **Staff credentials & session tokens** | **Strictly in memory only** — never persisted in IndexedDB, `localStorage`, or service worker caches (`C23`) | Proposed staff bearer / Secure HttpOnly SameSite cookie (`no-store`) | Identity provider + MFA + membership audit log | Scoped per office (`T01`) | Never public | Short-lived session; immediate revocation on role change |
| **Optional alert contact (P1, deferred)** | Off and hidden in P0 prototype (`F17`) | Not enabled in P0 | Separate encrypted `contacts` table if approved later | Never shared | Never public | Delete 30 days after final follow-up or unsubscribe |

---

## 2. Shared-device, offline storage, and cache risk matrix (`T02`, `T09`, `C25`–`C27`)

| Risk | Potential harm | Implemented / proposed control | Verification | Remaining residual risk |
|---|---|---|---|---|
| **Shared phone or borrowed browser** | Another person opens the device and reads an unsent draft, photo preview, or recovery code (`T02`, `T09`). | Saving stays **OFF by default**; shared-phone warning appears before sending; recovery code stays masked (`••••`) until deliberately revealed; **"Clear this session"** wipes memory, previews, and offers separate IndexedDB deletion. | Vitest (`app-walkthrough.test.ts`), Playwright 360px E2E (`resolba.spec.ts`) | Browser storage cannot protect against a malicious OS user or compromised browser extension while a consented draft remains saved. |
| **Browser storage eviction or denied quota** | Resident assumes a saved draft or queued report is permanently durable (`C26`). | Never display a receipt before server commit; handle `QuotaExceededError` / storage denial by keeping form usable in memory; request `navigator.storage.persist()` when consented without promising durability. | Vitest (`storage-and-evidence.test.ts`) | Evicted unsent drafts cannot be restored if cleared by the OS before upload. |
| **Weak randomness on older browsers** | Predictable recovery token allows unauthorized private report access (`F03`, `T09`). | Require Web Crypto `crypto.getRandomValues` (256-bit secret); disable sending and queueing when unavailable while keeping form text editable; never fall back to `Math.random()`. | Vitest (`canonical-and-crypto.test.ts`), simulator drawer toggle | Users on unsupported browsers must switch browsers or use an approved assisted-intake channel. |
| **Service Worker caching private or withdrawn data** | Withdrawn public cases, private status, or staff records persist in Cache Storage (`C13`, `C27`, `C40`). | [sw.js](../../../frontend/public/sw.js) caches only the versioned static shell and explicitly skips `/api/`, `/cases`, `/data`, `/track`, `/receipt`, `/staff`, and `/media`, plus honors `Cache-Control: no-store`. | Real Chromium Playwright SW audit (`resolba.spec.ts`, Test 4) | Operator must still test CDN/reverse-proxy cache purging after withdrawal (`G3`, `C40`). |
| **Staff session persistence on shared office PC** | Next shift officer accesses previous office's cases (`T01`, `C23`). | Staff workspace stays online-only, stores zero credentials in `localStorage`/`IndexedDB`, wipes private queues immediately on sign-out or `401` revocation, and never queues staff edits offline. | Vitest (`staff-rbac.test.ts`), Playwright E2E (`resolba.spec.ts`, Test 5) | Final operator deployment must pair with short session lifetimes, idle timeouts, and MFA (`B09`). |

---

## 3. Re-identification, photo metadata, and accusation safeguards (`T02`, `T04`, `T05`, `T13`)

1. **Incidental personal data in text and photos:** Residents are prompted to omit names, phone numbers, and private addresses; every public projection starts from an **empty summary** in the Publisher screen so raw report text cannot leak by default (`C13`).
2. **EXIF and polyglot file controls:** Client-side preview checks JPEG/PNG magic bytes and re-encodes via Canvas (`1600px`, quality `0.75`), stripping EXIF before upload for ordinary reports. Server quarantine (`B08`) must still independently validate magic bytes, enforce <= 10 MB / <= 25 MP limits, re-encode sanitized derivatives, and never serve original object keys.
3. **Non-accusation and safety:** Automated coordinate flags or optional P2 photo/satellite comparisons remain private leads for human review; Resolba makes no legal finding of wrongdoing and never instructs residents to revisit a hazardous site.
4. **Backup restore and withdrawal replay (`C22`, `C40`):** Restoring an older backup must reapply the deletion and withdrawal ledger before opening public reads or rebuilding exports.

---

## 4. Operator and DPO sign-off checklist (required before Gate G1 / real intake)

| # | Decision / document needed | Owner | Status |
|---|---|---|---|
| 1 | Named **Personal Information Controller (PIC)** and any **Personal Information Processor (PIP)** agreements | Operator + Partners | Open (`Q06`) |
| 2 | Documented **lawful basis** under RA 10173 (ordinary vs. sensitive personal information) and resident privacy notice in English and Filipino | Operator + DPO | Open (`Q06`) |
| 3 | **Data classification and residency review** under Executive Order 119 (confirm whether approved hosting qualifies for each record class) | Originating Agency + Operator + DPO | Open (`data-governance.md`) |
| 4 | Approved **retention schedules** and **deletion-marker expiry window** (how long `410` is returned after erasure before falling back to `409 recovery_unresolved`) | Operator + DPO | Open (`Q06`, `offline-protocol.md`) |
| 5 | **Data subject rights & takedown contact** (access, correction, deletion, objection, emergency withdrawal SLA) | Operator + DPO | Open (`data-governance.md`) |
| 6 | **Breach & incident response drill** (containment, NPC notification workflow, credential revocation, isolated backup restore) | Operator + DPO + Both fellows | Open (`G3`, `security.md`) |
| 7 | **Independent security & accessibility review** (penetration/upload/RBAC verification + manual screen-reader/keyboard audit `C20`) | @STR4T-coder + external reviewer where feasible | Open (`B17`, `G2`) |

Return to [human guides](../README.md) or [data governance](../../technical/data-governance.md).
