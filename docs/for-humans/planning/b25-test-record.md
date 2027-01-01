# B25 Svelte 5 prototype and client test record

## Merged prototype

On 31 December 2026 the team merged [PR 1](https://github.com/Zyxavy/Resolba/pull/1) as `ca377ef`. Its files match the reviewed commit `8f879a8`. The earlier environment and measurements below remain a historical record.

| Check on the reviewed build | Result and limits |
|---|---|
| Clean build and unit tests | Svelte reported zero errors and warnings. All 51 unit tests passed. Both GitHub checks passed. |
| Chromium at 360 pixels | All 11 simulator tests and six intercepted HTTP tests passed. The browser ran real IndexedDB and service worker operations. The tests used fictional data. |
| C29 regression checks | Three tests failed on `699b817` and passed on `8f879a8`. They cover an empty completion reply, dismissal during upload and clearing a session before transmission. |
| N09 initial route | The build measured 67.43 KB of compressed JavaScript within 70.46 KB total using gzip. The limits are 100 KB and 200 KB respectively. |

Repeat the [frontend commands](../../../frontend/README.md#commands) on the revision under review. @STR4T-coder owns the phone and accessibility checks. Both fellows own the integrated retest. The [readiness review](../../technical/phase-6-9.md) lists outstanding work.

## Earlier prototype record

Maintained by @STR4T-coder following [testing.md#record-a-result](../../technical/testing.md#record-a-result) and [testing.md#svelte-5-prototype-and-performance-checks](../../technical/testing.md#svelte-5-prototype-and-performance-checks).

> **Important status boundary:** Every automated pass below ran against **simulated local server responses** (`SimulatedResolbaClient` / `SimulatedStaffBackend` or mocked `fetch`), with zero external agency or partner connections. Per [testing.md](../../technical/testing.md#release-checks), simulated results record prototype behavior under `B04`/`B25` only and **cannot** close integrated release checks (`B07`, `B17`, `G2`).

---

## Environment snapshot (31 December 2026)

| Field | Recorded value |
|---|---|
| Branch | `str4t-coder/frontend-security` |
| Base commit verified before this update | `c3d8b2f` (`Add Playwright 360px mobile E2E, axe-core a11y, SW cache audit and CI workflow`) |
| Host OS / runtime | Windows (Node `v26.13.1`, npm `11.20.0`, Python `3.13.0`) |
| Test runners | `svelte-check 4.x`, `vitest 5.1.2` (`jsdom 31.3.0`, `fake-indexeddb 6.0.0`), `@playwright/test` + `@axe-core/playwright` (Chromium `161.0.8219.4`, `360x800` mobile viewport) |
| External services | **None** — all backend/partner exchanges simulated locally (`outboundPartnerMessages = 0`) |

---

## Recorded checks (client prototype & build)

| Check / ID | Scope & dependency label | Command / evidence | Observed result | Status | Next owner |
|---|---|---|---|---|---|
| **Type & Svelte 5 check** (`B04`, `B25`) | Local static build | `npm.cmd run check` | `0 errors and 0 warnings` | **Passed (Local build)** | @STR4T-coder |
| **Canonical v1, Web Crypto, Partner links, PHT** (`C01`, `C03`, `C24`, `F01`, `F03`, `T08`) | Local unit (`tests/canonical-and-crypto.test.ts`) | `npm.cmd test` (14 tests) | Exact `testing.md` fixtures match; duplicate nested JSON keys rejected; disabled CSPRNG blocks sending; open redirects blocked; `16:15 UTC` renders `00:15 PHT` | **Passed (Unit / Simulated)** | @STR4T-coder |
| **Intake replay & Phase 6.5 Findings 1–3** (`C03`, `C04`, `C28`, `C41`) | Simulated local server (`tests/intake-protocol.test.ts`) | `npm.cmd test` (11 tests) | Concurrent identical submits return one `201` + one `200` (1 report); `intake_paused` requires manual Resume; recovery succeeds while paused/retired; `410` -> `409` deletion marker lifecycle verified; `edition-A` preserved | **Passed (Simulated)** — integrated DB test open | @Zyxavy + @STR4T-coder (`B06`, `B07`) |
| **IndexedDB storage, v1→v2 migration, photo magic-bytes & export verification** (`C05`, `C13`, `C25`–`C27`, `C29`, `C40`, `T04`) | `fake-indexeddb` + simulated server (`tests/storage-and-evidence.test.ts`) | `npm.cmd test` (6 tests) | Separate consent enforced; v1→v2 preserves drafts & marks unknown history `recover`; SVG-as-PNG & >25 MP rejected; expired upload renewed under same `client_evidence_id`; export SHA-256 + `Dataset-Version` mismatch rejected | **Passed (Simulated)** — integrated storage test open | @STR4T-coder + @Zyxavy (`B08`, `B26`, `B28`) |
| **HTTP wire-contract checks** (`B07`, `C03`, `C04`, `C29`, `C40`, `T08`) | Mocked `fetch` (`tests/http-client.test.ts`) | `npm.cmd test` (7 tests) | Verifies `X-Report-Token`, `Idempotency-Key`, `Intake-Mode`, `Retry-After`, `Dataset-Version`, `cache: no-store`, malformed receipt pre-check, and safe loopback/HTTPS URL enforcement | **Passed (Mocked HTTP)** — live local FastAPI test open | @STR4T-coder + @Zyxavy (`B07`) |
| **Staff RBAC, 2-office isolation, 409 conflict & withdrawal** (`B09`, `B11`, `B13`, `C06`–`C13`, `C23`) | Simulated staff backend (`tests/staff-rbac.test.ts`) | `npm.cmd test` (7 tests) | Cross-office `403`, immediate reassignment revocation, `409 stale_version`, dispute reopens to `in_progress`, admin self-grant denied, 2nd-reviewer publisher approval, live withdrawal | **Passed (Simulated)** — integrated backend test open | @STR4T-coder + @Zyxavy (`B09`–`B13`) |
| **360px Mobile E2E, WCAG 2.2 AA (`axe`), real IndexedDB & SW cache audit** (`B04`, `B25`, `C03`, `C04`, `C09`, `C20`, `C23`, `C25`–`C28`, `C41`, `N01`, `N02`) | Real Chromium `161` + real IndexedDB + real `/sw.js` + **Simulated** API (`e2e/resolba.spec.ts`) | `npm.cmd run test:e2e` (5 E2E specs) | **0 WCAG 2.2 AA violations** across `/report`, `/report/review`, `/saved`, `/track`, `/cases`, `/data`, `/staff`; zero 360px overflow; real IndexedDB draft survives reload & offline; `/sw.js` caches only static shell (0 private/public routes) and serves offline; caught & fixed Svelte 5 proxy `DataCloneError` on draft edit | **Passed (Simulated server / real browser storage & SW)** | @STR4T-coder |
| **Initial-route production bundle budget (`N09`)** | Production `vite build` (`dist/index.html` waterfall) | `npm.cmd run build` + `npm.cmd run budget` | Initial JS: **65.35 KB gzip** (<= 100 KB); initial total (HTML+CSS+JS): **68.37 KB gzip** (<= 200 KB); lazy staff chunks separated (`10.33 KB` + `5.69 KB` gzip); 0 web fonts; 0 map bundles | **Passed (Production build)** | @STR4T-coder |
| **Dependency supply-chain scan (`T12`)** | Local lockfile (`frontend/package-lock.json`) | `npm.cmd audit` | `0 vulnerabilities` across 122 packages | **Passed (Local snapshot)** | Both fellows (CI gate) |
| **Specification trace coverage** | Docs (`specs/check_coverage.py`) | `python specs/check_coverage.py` | 34 requirements, 14 threats, 44 scenarios, 8 separate procedures | **Passed (Docs)** | Both fellows |

---

## Remaining open checks (required before closing B25, B07, and B17)

| Check / ID | What is still needed | Status | Owner |
|---|---|---|---|
| **Real Android device lab run (`B25`, `N02`, `N10`)** | Test production build on a representative Android phone (~2 GB RAM) across cold/warm loads on slow 3G, constrained 4G, and offline. Record device model, OS, browser, LCP, INP, CLS, memory, and recovery behavior. | **Not run** | @STR4T-coder |
| **Manual keyboard & screen-reader walkthrough (`C20`, `N01`)** | Complete reporting, tracking, EN/FIL mid-draft switch, and staff decision tasks with keyboard alone and TalkBack/NVDA. Verify focus return on Back/dialogs, single retry announcement, and that hidden recovery codes are never spoken aloud. | **Not run** | @STR4T-coder |
| **200% zoom & comprehension study (`C20`, `ux.md`)** | Verify 200% zoom usability and test resident comprehension ("who received the report?" / "who checked the repair?") with consenting participants using fictional data once approved. | **Not run** | @STR4T-coder |
| **Integrated January demonstration (`B07`, `C02`–`C04`, `C28`, `C41`)** | Point `VITE_API_BASE_URL` (`.env.local`) at @Zyxavy's local FastAPI + PostgreSQL/PostGIS backend (`B03`, `B06`, `B27`) and verify 1 DB row on dropped-reply recovery and 0 rows on refused paused send. | **Blocked** (waiting on local FastAPI + DB `B03`/`B06`/`B27`) | @Zyxavy + @STR4T-coder |
| **Integrated offline & evidence release checks (`B17`, `C25`–`C29`)** | Repeat C25–C29 on the integrated Svelte 5 + FastAPI + PostGIS + quarantine worker build and record final N09/N10 measurements separately from field telemetry. | **Blocked** (waiting on `B07`–`B15`, `B27`, `B28`) | Both fellows |

---

## Real-device B25 measurement template (ready to fill on Android)

| Run | Device model / RAM | OS & browser | Network profile | Cold/Warm | LCP (<= 2.5 s) | INP (<= 200 ms) | CLS (<= 0.1) | Tasks C25–C29 & notes |
|---|---|---|---|---|---:|---:|---:|---|
| 1 | _TBD (target: ~2 GB Android)_ | _TBD_ | Slow 3G | Cold | _TBD_ | _TBD_ | _TBD_ | _Not run_ |
| 2 | _TBD_ | _TBD_ | Slow 3G | Warm | _TBD_ | _TBD_ | _TBD_ | _Not run_ |
| 3 | _TBD_ | _TBD_ | Constrained 4G | Cold | _TBD_ | _TBD_ | _TBD_ | _Not run_ |
| 4 | _TBD_ | _TBD_ | Offline (after 1st visit) | Warm | _TBD_ | _TBD_ | _TBD_ | _Not run_ |

Return to [developer handover](../../technical/handover.md) or [inception report](inception-report.md).
