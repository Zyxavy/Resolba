# Resolba Frontend Prototype (Svelte 5 — B04 / B25 / B26)

Local, accessible, offline-capable reporting prototype built with **Svelte 5**, **TypeScript**, and **Vite** per [ADR 011](../docs/adr/README.md#frontend-choice), [UX specification](../docs/technical/ux.md), and the [offline protocol](../docs/technical/offline-protocol.md).

> **Simulated local mode only:** This prototype uses local fictional fixtures and an in-memory OpenAPI 0.5.0 simulator. Zero requests leave the device for any government agency or partner. SvelteKit routing/SSR remains deferred until the operator hosting review ([ADR 011](../docs/adr/README.md#frontend-choice)).

## Commands

Run from `frontend/`:

```powershell
npm.cmd install
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run budget
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run dev
```

### Connecting to a local B07 backend

By default (no `.env.local`), the app uses the local in-memory fictional simulator with zero outbound network requests. To test against @Zyxavy's local FastAPI service (`B07`), copy [`.env.example`](.env.example) to `.env.local` and set `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`. Non-local plain-HTTP URLs are rejected automatically (`T08`).

## What this prototype covers

- **Accessible single-column reporting (`B04`, `N01`, `N02`, `C20`):** 360px-first layout, system fonts, 44×44px touch targets, linked error summary, focus management, EN/FIL switch preserving unsent form state, no mandatory map or location permission.
- **Offline drafts, explicit consent & IndexedDB (`B26`, `F23`, `C25`–`C27`):** Opt-in IndexedDB stores (`drafts`, `outbox`, `evidence_blobs`), separate draft vs queue/credential consent, shared-phone memory-only default, schema v1→v2 migration preserving drafts and marking unknown send history uncertain, storage-denied fallback, 7-day abandoned draft detection, and full local privacy cleanup.
- **Anonymous receipt recovery & January demonstration (`B25`, `F03`, `C03`, `C04`, `C28`, `C41`):** 256-bit Web Crypto tokens (43-char unpadded base64url, no weak fallback), version 1 canonical JSON comparison, `Intake-Mode: submit` vs `recover`, confirmed `503 intake_paused` manual resume, `409 recovery_unresolved` safety, and built-in **B25 / January Demo Simulator Controls** drawer.
- **Low-data photo validation & independent upload (`F04`, `F24`, `C05`, `C29`, `T04`):** Magic-byte JPEG/PNG validation (rejects SVG/polyglots/oversized/>25 MP), EXIF-stripping resized preview (`1600px`, JPEG quality `0.75`), independent per-photo upload with session renewal under the same `client_evidence_id`, keeping the text receipt valid if uploads fail.
- **Public cases, private tracking & export verification (`C01`, `C10`, `C13`, `C40`):** Private status via `X-Report-Token` header only, repair confirmation/dispute bound to `claim_ref`, separate agency vs independent verification states, and SHA-256 + `Dataset-Version` + row-count verification on JSON/CSV exports.
- **Lazy-loaded staff screens & RBAC (`B09`, `B11`, `B13`, `C06`–`C13`, `C23`):** Dynamically imported only when opening **Staff sign-in** (0 bytes added to the initial public route), keeping staff sessions strictly in memory, enforcing two-office isolation, optimistic version conflict recovery (`409`), safe resident messages, independent verification & atomic dispute reopening, empty-summary publication preview & live withdrawal, and second-reviewer publisher grants.
- **Performance budget (`N09`):** `npm.cmd run budget` measures initial-route gzipped HTML/CSS/JS/fonts against the 200 KB total / 100 KB JS limits, reports lazy chunks separately, and verifies no map library loads by default.
